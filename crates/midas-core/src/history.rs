//! Transactions, undo and redo from the inverses of the operations, with the rules of the editor's `History`: a transaction that
//! changes nothing leaves no step, a new step drops the redo list, forty steps are kept, `undo` commits an open transaction first and
//! `cancel` takes it back.
use crate::document::Document;
use crate::edit::{Command, Editor, Key, List, Op, Target, same};
use crate::json::Value;
use std::collections::{HashMap, HashSet};

/// The steps kept for undo.
pub const UNDO_LIMIT: usize = 40;

/// One step: the inverses of what it applied, oldest first.
struct Entry {
    label: String,
    inverses: Vec<Op>,
}

struct Pending {
    entry: Entry,
    /// The order of each list an insert, delete or reorder touched, as it was (`Editor::order`).
    lists: Vec<(List, (usize, u64))>,
}

pub struct History {
    editor: Editor,
    pending: Option<Pending>,
    undo: Vec<Entry>,
    redo: Vec<Entry>,
}

impl History {
    pub fn new(doc: Document) -> History {
        History { editor: Editor::new(doc), pending: None, undo: Vec::new(), redo: Vec::new() }
    }

    pub fn editor(&mut self) -> &mut Editor {
        &mut self.editor
    }

    pub fn document(&self) -> &Document {
        self.editor.document()
    }

    pub fn save(&self) -> String {
        self.editor.document().save()
    }

    pub fn undo_count(&self) -> usize {
        self.undo.len()
    }

    pub fn redo_count(&self) -> usize {
        self.redo.len()
    }

    pub fn pending_label(&self) -> Option<&str> {
        self.pending.as_ref().map(|p| p.entry.label.as_str())
    }

    pub fn undo_label(&self) -> Option<&str> {
        self.undo.last().map(|e| e.label.as_str())
    }

    pub fn redo_label(&self) -> Option<&str> {
        self.redo.last().map(|e| e.label.as_str())
    }

    /// Opens a transaction; inside one it does nothing.
    pub fn begin(&mut self, label: &str) {
        if self.pending.is_none() {
            self.pending = Some(Pending { entry: Entry { label: label.to_string(), inverses: Vec::new() }, lists: Vec::new() });
        }
    }

    /// Applies commands as part of the open transaction, or as a step of their own. All or none: a command that fails takes back the
    /// ones before it. Gives the applied primitives.
    pub fn apply(&mut self, commands: Vec<Command>) -> Result<Vec<Op>, String> {
        let alone = self.pending.is_none();
        self.begin("Edit");
        let kept = self.pending.as_ref().map_or(0, |p| p.entry.inverses.len());
        let mut diff = Vec::new();
        let result = commands.into_iter().try_for_each(|command| {
            for op in self.editor.expand(command)? {
                self.remember(&op);
                if let Some((applied, inverse)) = self.editor.primitive(op)? {
                    diff.push(applied);
                    self.pending.as_mut().expect("a transaction is open").entry.inverses.push(inverse);
                }
            }
            Ok::<_, String>(())
        });
        if let Err(problem) = result {
            let taken = self.pending.as_mut().map(|p| p.entry.inverses.split_off(kept)).unwrap_or_default();
            self.revert(taken);
            if alone {
                self.pending = None;
            }
            return Err(problem);
        }
        if alone {
            self.commit();
        }
        Ok(diff)
    }

    /// Writes that are no edit (what layout derives, the layers of a page that arrives late): applied, but no step and no inverse, so
    /// undo and redo pass them by. All or none. A layer is only added, since taking one out or moving it would move the places the
    /// kept inverses name.
    pub fn apply_unrecorded(&mut self, commands: Vec<Command>) -> Result<Vec<Op>, String> {
        let (mut diff, mut inverses) = (Vec::new(), Vec::new());
        let result = commands.into_iter().try_for_each(|command| {
            if !matches!(command, Command::Set { .. } | Command::Remove { .. } | Command::Insert { .. }) {
                return Err("an unrecorded apply only sets, removes and inserts".to_string());
            }
            for op in self.editor.expand(command)? {
                if let Op::Insert { list, .. } = &op
                    && self.pending.as_ref().is_some_and(|p| p.lists.iter().any(|(l, _)| l == list))
                {
                    return Err("the open transaction has changed this list".to_string());
                }
                if let Some((applied, inverse)) = self.editor.primitive(op)? {
                    diff.push(applied);
                    inverses.push(inverse);
                }
            }
            Ok(())
        });
        if let Err(problem) = result {
            self.revert(inverses);
            return Err(problem);
        }
        Ok(diff)
    }

    /// The order of a list before the first structural operation of the transaction on it.
    fn remember(&mut self, op: &Op) {
        let (Op::Insert { list, .. } | Op::Delete { list, .. } | Op::Reorder { list, .. }) = op else { return };
        let Some(pending) = &mut self.pending else { return };
        if pending.lists.iter().any(|(l, _)| l == list) {
            return;
        }
        if let Ok(order) = self.editor.order(list) {
            pending.lists.push((list.clone(), order));
        }
    }

    /// Whether the document is back to what it was when the transaction opened.
    fn unchanged(&mut self, pending: &Pending) -> bool {
        for (list, order) in &pending.lists {
            if self.editor.order(list).unwrap_or_default() != *order {
                return false;
            }
        }
        // Per path, its first inverse holds the first value, and the first removal of it the first place.
        let mut paths: HashMap<(&Target, &[Key]), (Op, bool)> = HashMap::new();
        let mut removed = HashSet::new();
        for op in &pending.entry.inverses {
            match op {
                Op::Set { on, path, before, .. } => {
                    let (first, placed) = paths.entry((on, path)).or_insert_with(|| (op.clone(), false));
                    if let (Op::Set { before: place, .. }, false) = (first, &placed)
                        && before.is_some()
                    {
                        place.clone_from(before);
                        *placed = true;
                    }
                }
                Op::Remove { on, path } => {
                    paths.entry((on, path)).or_insert_with(|| (op.clone(), false));
                }
                Op::Insert { list, value, .. } => {
                    let Value::Obj(object) = value else { continue };
                    let Some(Value::Str(id)) = object.get("id") else { continue };
                    // The lists are as they were, so an item that is not there was added by this transaction.
                    if removed.insert((list, id)) && self.editor.item(list, id).is_some_and(|now| !same(&now, value)) {
                        return false;
                    }
                }
                _ => {}
            }
        }
        paths.values().all(|(first, _)| self.editor.holds(first))
    }

    /// Ends the transaction. `false` when there was none or it changed nothing.
    pub fn commit(&mut self) -> bool {
        let Some(pending) = self.pending.take() else { return false };
        if pending.entry.inverses.is_empty() || self.unchanged(&pending) {
            return false;
        }
        self.undo.push(pending.entry);
        if self.undo.len() > UNDO_LIMIT {
            self.undo.remove(0);
        }
        self.redo.clear();
        true
    }

    /// Applies inverses, newest first. Gives what was applied and the inverses of that.
    fn revert(&mut self, inverses: Vec<Op>) -> (Vec<Op>, Vec<Op>) {
        let (mut diff, mut back) = (Vec::new(), Vec::new());
        for op in inverses.into_iter().rev() {
            // An inverse is applied to the state its operation left. Only an unrecorded write can have taken away what it names
            // (an object a value was in), and then there is nothing to take back: what is derived is derived again.
            if let Ok(Some((applied, inverse))) = self.editor.primitive(op) {
                diff.push(applied);
                back.push(inverse);
            }
        }
        (diff, back)
    }

    /// Takes the open transaction back.
    pub fn cancel(&mut self) -> Vec<Op> {
        let Some(pending) = self.pending.take() else { return Vec::new() };
        self.revert(pending.entry.inverses).0
    }

    /// The step's label and the diff, or `None` with nothing to undo.
    pub fn undo(&mut self) -> Option<(String, Vec<Op>)> {
        self.commit();
        let entry = self.undo.pop()?;
        let (diff, inverses) = self.revert(entry.inverses);
        self.redo.push(Entry { label: entry.label.clone(), inverses });
        Some((entry.label, diff))
    }

    /// `None` with nothing to redo, or while a transaction is open.
    pub fn redo(&mut self) -> Option<(String, Vec<Op>)> {
        if self.pending.as_ref().is_some_and(|p| !p.entry.inverses.is_empty()) {
            return None;
        }
        let entry = self.redo.pop()?;
        let (diff, inverses) = self.revert(entry.inverses);
        self.undo.push(Entry { label: entry.label.clone(), inverses });
        Some((entry.label, diff))
    }
}
