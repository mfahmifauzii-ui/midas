//! The writes of a document: five primitive operations (set, remove, insert, delete, reorder), each of which has a primitive inverse,
//! and the commands built from them (a delete that takes a layer's descendants, a move). Applying a command gives the primitives that
//! were applied, which is the diff a JavaScript mirror applies to its plain objects to stay equal to the document, key order included.
//! An id index finds a layer without walking the file, and the token [`Store`] is kept in step with the variables.
use crate::document::{Collection, Document, Field, Node, Page, Record, Variable, record_of, value_of};
use crate::json::{self, Object, Value, Writer};
use crate::tokens::Store;
use rustc_hash::FxHasher;
use std::collections::{HashMap, HashSet};
use std::hash::{Hash, Hasher};

/// The object a property operation writes.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum Target {
    Doc,
    Page(String),
    Node(String),
    Variable(String),
    Collection(String),
}

/// A list of records found by id.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum List {
    Pages,
    /// The layers of a page.
    Nodes(String),
    Variables,
    Collections,
}

/// One step of a property path: a member of an object or a place in an array.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum Key {
    Name(String),
    Index(usize),
}

#[derive(Debug, Clone, PartialEq)]
pub enum Op {
    /// An existing member keeps its place; a new one is written last, or as `before` says (`Some(None)` is last).
    Set { on: Target, path: Vec<Key>, value: Value, before: Option<Option<String>> },
    Remove { on: Target, path: Vec<Key> },
    Insert { list: List, index: usize, value: Value },
    Delete { list: List, id: String, index: usize },
    Reorder { list: List, id: String, index: usize },
}

/// What a caller asks for. Every command is applied as primitives.
#[derive(Debug, Clone, PartialEq)]
pub enum Command {
    Set { on: Target, path: Vec<Key>, value: Value },
    Remove { on: Target, path: Vec<Key> },
    /// At the end without an index.
    Insert { list: List, index: Option<usize>, value: Value },
    /// A layer takes its descendants with it.
    Delete { list: List, id: String },
    Reorder { list: List, id: String, index: usize },
    /// A layer to another parent (`None`: the page itself), place or page. Its descendants go with it to another page.
    Move { id: String, parent: Option<String>, page: Option<String>, index: Option<usize> },
}

trait Keyed: Record + Field + Clone {
    fn id(&self) -> Option<&str>;
}

macro_rules! keyed {
    ($($type:ty),*) => {$(
        impl Keyed for $type {
            fn id(&self) -> Option<&str> {
                self.id.as_deref()
            }
        }
    )*};
}
keyed!(Page, Node, Variable, Collection);

/// Runs `$body` with `$items` as the vector a [`List`] names.
macro_rules! with_list {
    ($doc:expr, $list:expr, |$items:ident| $body:expr) => {
        match $list {
            List::Pages => {
                let $items = $doc.pages.as_mut().ok_or("the document has no pages")?;
                $body
            }
            List::Nodes(page) => {
                let page = $doc.pages.iter_mut().flatten().find(|p| p.id.as_deref() == Some(page.as_str())).ok_or_else(|| format!("no page {page}"))?;
                let $items = page.nodes.as_mut().ok_or("the page has no layers list")?;
                $body
            }
            List::Variables => {
                let $items = $doc.variables.as_mut().and_then(|v| v.items.as_mut()).ok_or("the document has no variables")?;
                $body
            }
            List::Collections => {
                let $items = $doc.variables.as_mut().and_then(|v| v.collections.as_mut()).ok_or("the document has no collections")?;
                $body
            }
        }
    };
}

/// Where each layer is. A structural edit leaves the places after it stale; a lookup that finds another layer at its place counts the
/// page again.
#[derive(Default)]
struct Index {
    at: HashMap<String, (usize, usize)>,
}

impl Index {
    fn of(doc: &Document) -> Index {
        let mut index = Index::default();
        for (p, page) in doc.pages.iter().flatten().enumerate() {
            for (i, node) in page.nodes.iter().flatten().enumerate() {
                if let Some(id) = &node.id {
                    index.at.insert(id.clone(), (p, i));
                }
            }
        }
        index
    }

    fn find(&mut self, doc: &Document, id: &str) -> Option<(usize, usize)> {
        let &(page, at) = self.at.get(id)?;
        let nodes = doc.pages.as_ref()?.get(page)?.nodes.as_ref()?;
        if nodes.get(at).and_then(|n| n.id.as_deref()) == Some(id) {
            return Some((page, at));
        }
        for (i, node) in nodes.iter().enumerate() {
            if let Some(place) = node.id.as_deref().and_then(|id| self.at.get_mut(id)) {
                *place = (page, i);
            }
        }
        self.at.get(id).copied()
    }
}

/// A document open for writing.
pub struct Editor {
    pub(crate) doc: Document,
    index: Index,
    store: Option<Store>,
}

impl Editor {
    pub fn new(doc: Document) -> Editor {
        let index = Index::of(&doc);
        Editor { doc, index, store: None }
    }

    pub fn document(&self) -> &Document {
        &self.doc
    }

    pub fn node(&mut self, id: &str) -> Option<&Node> {
        let (page, at) = self.index.find(&self.doc, id)?;
        self.doc.pages.as_ref()?.get(page)?.nodes.as_ref()?.get(at)
    }

    /// The token resolver of the document's variables as they are now.
    pub fn store(&mut self) -> &Store {
        let doc = &self.doc;
        self.store.get_or_insert_with(|| Store::new(&doc.variables.as_ref().map(|v| serde_of(&value_of(v))).unwrap_or_default()))
    }

    fn record(&mut self, on: &Target) -> Result<&mut dyn Record, String> {
        let missing = || format!("no such target: {on:?}");
        Ok(match on {
            Target::Doc => &mut self.doc.root,
            Target::Page(id) => self.doc.pages.iter_mut().flatten().find(|p| p.id.as_deref() == Some(id)).ok_or_else(missing)?,
            Target::Node(id) => {
                let (page, at) = self.index.find(&self.doc, id).ok_or_else(missing)?;
                self.doc.pages.as_mut().and_then(|p| p[page].nodes.as_mut()).map(|n| &mut n[at]).ok_or_else(missing)?
            }
            Target::Variable(id) => {
                self.doc.variables.as_mut().and_then(|v| v.items.iter_mut().flatten().find(|i| i.id.as_deref() == Some(id))).ok_or_else(missing)?
            }
            Target::Collection(id) => {
                self.doc.variables.as_mut().and_then(|v| v.collections.iter_mut().flatten().find(|c| c.id.as_deref() == Some(id))).ok_or_else(missing)?
            }
        })
    }

    /// The member that names an object's property path, refusing the ones the lists and the index own.
    fn head<'a>(on: &Target, path: &'a [Key]) -> Result<&'a str, String> {
        let Some(Key::Name(key)) = path.first() else { return Err("a path starts with a member name".into()) };
        let owned = match on {
            Target::Doc => ["pages", "variables"].contains(&key.as_str()),
            Target::Page(_) => ["id", "nodes"].contains(&key.as_str()),
            _ => key == "id",
        };
        if owned { Err(format!("{key} is not written as a property")) } else { Ok(key) }
    }

    fn set(&mut self, on: &Target, path: &[Key], value: Value, before: Option<&str>) -> Result<Op, String> {
        let key = Self::head(on, path)?;
        let record = self.record(on)?;
        let Some(old) = record.member(key) else {
            if path.len() > 1 {
                return Err(format!("no member {key}"));
            }
            record.set_member(key, value, before);
            return Ok(Op::Remove { on: on.clone(), path: path.to_vec() });
        };
        if path.len() == 1 {
            record.set_member(key, value, None);
            return Ok(Op::Set { on: on.clone(), path: path.to_vec(), value: old, before: None });
        }
        let mut top = old;
        let (at, last) = descend(&mut top, &path[1..])?;
        let inverse = match (at, last) {
            (Value::Obj(object), Key::Name(name)) => match object.get_mut(name) {
                Some(slot) => Op::Set { on: on.clone(), path: path.to_vec(), value: std::mem::replace(slot, value), before: None },
                None => {
                    let place = before.and_then(|b| object.get_index_of(b)).unwrap_or(object.len());
                    object.shift_insert(place, name.clone(), value);
                    Op::Remove { on: on.clone(), path: path.to_vec() }
                }
            },
            (Value::Arr(items), Key::Index(i)) if *i < items.len() => {
                Op::Set { on: on.clone(), path: path.to_vec(), value: std::mem::replace(&mut items[*i], value), before: None }
            }
            (Value::Arr(items), Key::Index(i)) if *i == items.len() => {
                items.push(value);
                Op::Remove { on: on.clone(), path: path.to_vec() }
            }
            _ => return Err("the path does not fit the value".into()),
        };
        record.set_member(key, top, None);
        Ok(inverse)
    }

    /// `None` when there is nothing to remove, as a JavaScript `delete` of a missing property.
    fn remove(&mut self, on: &Target, path: &[Key]) -> Result<Option<Op>, String> {
        let key = Self::head(on, path)?;
        let record = self.record(on)?;
        let Some(mut top) = record.member(key) else { return Ok(None) };
        if path.len() == 1 {
            let before = Some(record.key_after(key).map(str::to_string));
            record.remove_member(key);
            return Ok(Some(Op::Set { on: on.clone(), path: path.to_vec(), value: top, before }));
        }
        let (at, last) = descend(&mut top, &path[1..])?;
        let inverse = match (at, last) {
            (Value::Obj(object), Key::Name(name)) => {
                let Some((place, _, old)) = object.shift_remove_full(name) else { return Ok(None) };
                let before = Some(object.get_index(place).map(|(k, _)| k.clone()));
                Op::Set { on: on.clone(), path: path.to_vec(), value: old, before }
            }
            (Value::Arr(items), Key::Index(i)) if *i < items.len() => {
                // The array as it was: an element cannot be inserted back by a set.
                let old = Value::Arr(items.clone());
                items.remove(*i);
                Op::Set { on: on.clone(), path: path[..path.len() - 1].to_vec(), value: old, before: None }
            }
            (Value::Arr(_), Key::Index(_)) => return Ok(None),
            _ => return Err("the path does not fit the value".into()),
        };
        record.set_member(key, top, None);
        Ok(Some(inverse))
    }

    pub(crate) fn len(&mut self, list: &List) -> Result<usize, String> {
        with_list!(self.doc, list, |items| Ok(items.len()))
    }

    /// The length of a list and a hash of its ids in order.
    pub(crate) fn order(&mut self, list: &List) -> Result<(usize, u64), String> {
        with_list!(self.doc, list, |items| {
            let mut hash = FxHasher::default();
            for item in items.iter() {
                item.id().hash(&mut hash);
            }
            Ok((items.len(), hash.finish()))
        })
    }

    /// A record of a list as the value it is written as.
    pub(crate) fn item(&mut self, list: &List, id: &str) -> Option<Value> {
        let find = |editor: &mut Editor| -> Result<Option<Value>, String> {
            with_list!(editor.doc, list, |items| Ok(items.iter().find(|i| i.id() == Some(id)).map(value_of)))
        };
        find(self).ok().flatten()
    }

    fn position(&mut self, list: &List, id: &str) -> Result<usize, String> {
        let missing = || format!("no item {id} in {list:?}");
        if let List::Nodes(page) = list {
            let (p, at) = self.index.find(&self.doc, id).ok_or_else(missing)?;
            let on_page = self.doc.pages.as_ref().and_then(|pages| pages[p].id.as_deref()) == Some(page.as_str());
            return if on_page { Ok(at) } else { Err(missing()) };
        }
        with_list!(self.doc, list, |items| items.iter().position(|i| i.id() == Some(id)).ok_or_else(missing))
    }

    fn insert(&mut self, list: &List, index: usize, value: Value) -> Result<Op, String> {
        fn put<T: Keyed>(items: &mut Vec<T>, index: usize, value: Value, taken: impl Fn(&str) -> bool) -> Result<String, String> {
            let item: T = record_of(value).ok_or("an inserted item is an object")?;
            let id = item.id().ok_or("an inserted item has a string id")?.to_string();
            if taken(&id) || items.iter().any(|i| i.id() == Some(&id)) {
                return Err(format!("the id {id} is taken"));
            }
            if index > items.len() {
                return Err(format!("no place {index}"));
            }
            items.insert(index, item);
            Ok(id)
        }
        let id = match list {
            List::Nodes(page) => {
                let p = self.doc.pages.iter().flatten().position(|p| p.id.as_deref() == Some(page)).ok_or_else(|| format!("no page {page}"))?;
                let nodes = self.doc.pages.as_mut().and_then(|pages| pages[p].nodes.as_mut()).ok_or("the page has no layers list")?;
                let taken = &self.index.at;
                // The index answers for the whole file, the page included.
                let item: Node = record_of(value).ok_or("an inserted item is an object")?;
                let id = item.id.clone().ok_or("an inserted item has a string id")?;
                if taken.contains_key(&id) {
                    return Err(format!("the id {id} is taken"));
                }
                if index > nodes.len() {
                    return Err(format!("no place {index}"));
                }
                nodes.insert(index, item);
                self.index.at.insert(id.clone(), (p, index));
                id
            }
            List::Pages => {
                let ids: Vec<&str> = match &value {
                    Value::Obj(page) => match page.get("nodes") {
                        Some(Value::Arr(nodes)) => nodes.iter().filter_map(|n| if let Value::Obj(n) = n { string_of(n.get("id")) } else { None }).collect(),
                        _ => Vec::new(),
                    },
                    _ => Vec::new(),
                };
                let mut seen = HashSet::new();
                if let Some(id) = ids.iter().find(|id| !seen.insert(**id) || self.index.at.contains_key(**id)) {
                    return Err(format!("the id {id} is taken"));
                }
                let id = with_list!(self.doc, list, |items| put(items, index, value, |_| false))?;
                self.index = Index::of(&self.doc);
                id
            }
            _ => with_list!(self.doc, list, |items| put(items, index, value, |_| false))?,
        };
        Ok(Op::Delete { list: list.clone(), id, index })
    }

    fn delete(&mut self, list: &List, id: &str) -> Result<(usize, Op), String> {
        let at = self.position(list, id)?;
        let value = with_list!(self.doc, list, |items| Ok::<_, String>(items.remove(at).into_value()))?;
        match list {
            List::Nodes(_) => {
                self.index.at.remove(id);
            }
            List::Pages => self.index = Index::of(&self.doc),
            _ => {}
        }
        Ok((at, Op::Insert { list: list.clone(), index: at, value }))
    }

    fn reorder(&mut self, list: &List, id: &str, index: usize) -> Result<Op, String> {
        let at = self.position(list, id)?;
        with_list!(self.doc, list, |items| {
            if index >= items.len() {
                return Err(format!("no place {index}"));
            }
            let item = items.remove(at);
            items.insert(index, item);
            Ok::<_, String>(())
        })?;
        if *list == List::Pages {
            self.index = Index::of(&self.doc);
        }
        Ok(Op::Reorder { list: list.clone(), id: id.to_string(), index: at })
    }

    /// Applies one primitive. Gives it back with its places filled in, and its inverse; `None` when it changes nothing.
    pub(crate) fn primitive(&mut self, mut op: Op) -> Result<Option<(Op, Op)>, String> {
        let inverse = match &mut op {
            Op::Set { on, path, value, before } => self.set(on, path, value.clone(), before.as_ref().and_then(|b| b.as_deref()))?,
            Op::Remove { on, path } => match self.remove(on, path)? {
                Some(inverse) => inverse,
                None => return Ok(None),
            },
            Op::Insert { list, index, value } => self.insert(list, *index, value.clone())?,
            Op::Delete { list, id, index } => {
                let (at, inverse) = self.delete(list, id)?;
                *index = at;
                inverse
            }
            Op::Reorder { list, id, index } => self.reorder(list, id, *index)?,
        };
        self.keep_store(&op);
        Ok(Some((op, inverse)))
    }

    /// A new value of one variable is written into the store; any other change of the variables drops it, to be made again when read.
    fn keep_store(&mut self, op: &Op) {
        let Some(store) = &mut self.store else { return };
        let stale = match op {
            Op::Set { on: Target::Variable(id), path, .. } | Op::Remove { on: Target::Variable(id), path } => {
                let values = matches!(path.first(), Some(Key::Name(k)) if k == "values");
                let now = self.doc.variables.iter().flat_map(|v| v.items.iter().flatten()).find(|i| i.id.as_deref() == Some(id)).and_then(|i| i.values.as_ref());
                !(values && store.set_values(id, now.map(serde_of).as_ref()))
            }
            Op::Set { on: Target::Collection(_), .. } | Op::Remove { on: Target::Collection(_), .. } => true,
            Op::Insert { list, .. } | Op::Delete { list, .. } | Op::Reorder { list, .. } => matches!(list, List::Variables | List::Collections),
            _ => false,
        };
        if stale {
            self.store = None;
        }
    }

    /// The primitives of a command. Only the ones that take several need the document.
    pub(crate) fn expand(&mut self, command: Command) -> Result<Vec<Op>, String> {
        Ok(match command {
            Command::Set { on, path, value } => vec![Op::Set { on, path, value, before: None }],
            Command::Remove { on, path } => vec![Op::Remove { on, path }],
            Command::Insert { list, index, value } => {
                let index = match index {
                    Some(i) => i,
                    None => self.len(&list)?,
                };
                vec![Op::Insert { list, index, value }]
            }
            Command::Reorder { list, id, index } => vec![Op::Reorder { list, id, index }],
            Command::Delete { list: List::Nodes(page), id } => {
                let list = List::Nodes(page);
                self.position(&list, &id)?;
                // Last first, so each delete leaves the places of the ones still to come.
                self.subtree(&list, &id)?.into_iter().rev().map(|(index, id)| Op::Delete { list: list.clone(), id, index }).collect()
            }
            Command::Delete { list, id } => vec![Op::Delete { list, id, index: 0 }],
            Command::Move { id, parent, page, index } => self.moved(id, parent, page, index)?,
        })
    }

    /// A layer and its descendants as `(place, id)`, in layer order.
    fn subtree(&mut self, list: &List, root: &str) -> Result<Vec<(usize, String)>, String> {
        let List::Nodes(page) = list else { return Err("only layers have descendants".into()) };
        let nodes = self.doc.pages.iter().flatten().find(|p| p.id.as_ref() == Some(page)).and_then(|p| p.nodes.as_ref()).ok_or_else(|| format!("no page {page}"))?;
        let mut children: HashMap<&str, Vec<&str>> = HashMap::new();
        for node in nodes {
            if let (Some(id), Some(Some(parent))) = (node.id.as_deref(), &node.parent_id) {
                children.entry(parent).or_default().push(id);
            }
        }
        let mut inside: HashSet<&str> = HashSet::from([root]);
        let mut queue = vec![root];
        while let Some(parent) = queue.pop() {
            for &child in children.get(parent).into_iter().flatten() {
                if inside.insert(child) {
                    queue.push(child);
                }
            }
        }
        Ok(nodes.iter().enumerate().filter_map(|(i, n)| n.id.as_deref().filter(|id| inside.contains(id)).map(|id| (i, id.to_string()))).collect())
    }

    fn moved(&mut self, id: String, parent: Option<String>, page: Option<String>, index: Option<usize>) -> Result<Vec<Op>, String> {
        let (p, _) = self.index.find(&self.doc, &id).ok_or_else(|| format!("no layer {id}"))?;
        let from = self.doc.pages.as_ref().and_then(|pages| pages[p].id.clone()).ok_or("a page without an id")?;
        let to = page.unwrap_or_else(|| from.clone());
        let source = List::Nodes(from.clone());
        let subtree = self.subtree(&source, &id)?;
        if let Some(parent) = &parent {
            if subtree.iter().any(|(_, i)| i == parent) {
                return Err("a layer cannot move into itself".into());
            }
            self.position(&List::Nodes(to.clone()), parent)?;
        }
        let parent = parent.map_or(Value::Null, Value::Str);
        let path = vec![Key::Name("parentId".into())];
        let node = self.node(&id).ok_or_else(|| format!("no layer {id}"))?;
        let changed = node.member("parentId").unwrap_or(Value::Null) != parent;
        if to == from {
            let mut ops = Vec::new();
            if changed {
                ops.push(Op::Set { on: Target::Node(id.clone()), path, value: parent, before: None });
            }
            if let Some(index) = index {
                ops.push(Op::Reorder { list: source, id, index });
            }
            return Ok(ops);
        }
        let target = List::Nodes(to);
        let at = match index {
            Some(i) => i,
            None => self.len(&target)?,
        };
        let mut ops: Vec<Op> = subtree.iter().rev().map(|(index, i)| Op::Delete { list: source.clone(), id: i.clone(), index: *index }).collect();
        for (n, (_, i)) in subtree.iter().enumerate() {
            let mut value = self.item(&source, i).ok_or("a layer that left")?;
            if *i == id && changed && let Value::Obj(object) = &mut value {
                object.insert("parentId".into(), parent.clone());
            }
            ops.push(Op::Insert { list: target.clone(), index: at + n, value });
        }
        Ok(ops)
    }
}

/// The container the last step of a path is in, and that step.
fn descend<'v, 'p>(mut value: &'v mut Value, path: &'p [Key]) -> Result<(&'v mut Value, &'p Key), String> {
    let (last, through) = path.split_last().ok_or("an empty path")?;
    for key in through {
        value = match (value, key) {
            (Value::Obj(object), Key::Name(name)) => object.get_mut(name),
            (Value::Arr(items), Key::Index(i)) => items.get_mut(*i),
            _ => None,
        }
        .ok_or("the path does not exist")?;
    }
    Ok((value, last))
}

fn string_of(value: Option<&Value>) -> Option<&str> {
    match value {
        Some(Value::Str(s)) => Some(s),
        _ => None,
    }
}

/// The value as `serde_json` holds it, for the token store.
fn serde_of(value: &Value) -> serde_json::Value {
    match value {
        Value::Null => serde_json::Value::Null,
        Value::Bool(b) => (*b).into(),
        // A whole number stays whole, so it prints as one.
        Value::Num(n) if n.fract() == 0.0 && n.abs() < 9e15 => (*n as i64).into(),
        Value::Num(n) => (*n).into(),
        Value::Str(s) => s.as_str().into(),
        Value::Utf16(u) => String::from_utf16_lossy(u).into(),
        Value::Arr(items) => items.iter().map(serde_of).collect(),
        Value::Obj(object) => serde_json::Value::Object(object.iter().map(|(k, v)| (k.clone(), serde_of(v))).collect()),
    }
}

/// Whether two values are written as the same text: a `==` of objects does not see their key order.
pub(crate) fn same(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Obj(a), Value::Obj(b)) => a.len() == b.len() && a.iter().zip(b).all(|((k, v), (l, w))| k == l && same(v, w)),
        (Value::Arr(a), Value::Arr(b)) => a.len() == b.len() && a.iter().zip(b).all(|(v, w)| same(v, w)),
        _ => a == b,
    }
}

impl Editor {
    /// Whether applying a property primitive would leave the text as it is. An object that is gone counts as unchanged: its list
    /// is compared on its own.
    pub(crate) fn holds(&mut self, op: &Op) -> bool {
        let (on, path, wanted, before) = match op {
            Op::Set { on, path, value, before } => (on, path, Some(value), before.as_ref()),
            Op::Remove { on, path } => (on, path, None, None),
            _ => return true,
        };
        let Some(Key::Name(key)) = path.first() else { return true };
        let Ok(record) = self.record(on) else { return true };
        let Some(mut top) = record.member(key) else { return wanted.is_none() };
        if path.len() == 1 {
            let placed = before.is_none_or(|b| record.key_after(key) == b.as_deref());
            return placed && wanted.is_some_and(|w| same(&top, w));
        }
        let Ok((at, last)) = descend(&mut top, &path[1..]) else { return wanted.is_none() };
        let (found, next) = match (at, last) {
            (Value::Obj(object), Key::Name(name)) => {
                (object.get(name), object.get_index_of(name).and_then(|i| object.get_index(i + 1)).map(|(k, _)| k.as_str()))
            }
            (Value::Arr(items), Key::Index(i)) => (items.get(*i), None),
            _ => (None, None),
        };
        match (found, wanted) {
            (Some(found), Some(wanted)) => before.is_none_or(|b| next == b.as_deref()) && same(found, wanted),
            (found, wanted) => found.is_none() && wanted.is_none(),
        }
    }
}

// The JSON of commands and diffs.

fn object_of(entries: Vec<(&str, Value)>) -> Value {
    Value::Obj(entries.into_iter().map(|(k, v)| (k.to_string(), v)).collect())
}

fn text(s: &str) -> Value {
    Value::Str(s.to_string())
}

fn target_value(on: &Target) -> Value {
    Value::Arr(match on {
        Target::Doc => vec![text("doc")],
        Target::Page(id) => vec![text("page"), text(id)],
        Target::Node(id) => vec![text("node"), text(id)],
        Target::Variable(id) => vec![text("variable"), text(id)],
        Target::Collection(id) => vec![text("collection"), text(id)],
    })
}

fn list_value(list: &List) -> Value {
    Value::Arr(match list {
        List::Pages => vec![text("pages")],
        List::Nodes(page) => vec![text("nodes"), text(page)],
        List::Variables => vec![text("variables")],
        List::Collections => vec![text("collections")],
    })
}

fn path_value(path: &[Key]) -> Value {
    Value::Arr(path.iter().map(|k| match k {
        Key::Name(n) => text(n),
        Key::Index(i) => Value::Num(*i as f64),
    }).collect())
}

/// The diff as JSON text: `[{"op": "set", "on": ["node", id], "path": [...], "value": ..., "before": ...}, ...]`.
pub fn diff_text(ops: &[Op]) -> String {
    let values = ops.iter().map(|op| match op {
        Op::Set { on, path, value, before } => {
            let mut entries = vec![("op", text("set")), ("on", target_value(on)), ("path", path_value(path)), ("value", value.clone())];
            if let Some(before) = before {
                entries.push(("before", before.as_deref().map_or(Value::Null, text)));
            }
            object_of(entries)
        }
        Op::Remove { on, path } => object_of(vec![("op", text("remove")), ("on", target_value(on)), ("path", path_value(path))]),
        Op::Insert { list, index, value } => object_of(vec![("op", text("insert")), ("list", list_value(list)), ("index", Value::Num(*index as f64)), ("value", value.clone())]),
        Op::Delete { list, id, index } => object_of(vec![("op", text("delete")), ("list", list_value(list)), ("id", text(id)), ("index", Value::Num(*index as f64))]),
        Op::Reorder { list, id, index } => object_of(vec![("op", text("reorder")), ("list", list_value(list)), ("id", text(id)), ("index", Value::Num(*index as f64))]),
    });
    let mut w = Writer::new(0);
    w.value(&Value::Arr(values.collect()));
    w.out
}

fn strings<'a>(value: Option<&'a Value>, what: &str) -> Result<Vec<&'a str>, String> {
    let Some(Value::Arr(items)) = value else { return Err(format!("{what} is a list")) };
    items.iter().map(|v| string_of(Some(v)).ok_or_else(|| format!("{what} holds strings"))).collect()
}

fn place(value: &Value) -> Result<usize, String> {
    match value {
        Value::Num(n) if *n >= 0.0 && n.fract() == 0.0 => Ok(*n as usize),
        _ => Err("an index is a whole number".into()),
    }
}

fn command_of(mut object: Object) -> Result<Command, String> {
    let mut take = |key: &str| object.shift_remove(key);
    let op = take("op");
    let (on, list, path, id) = (take("on"), take("list"), take("path"), take("id"));
    let (value, index, parent, page) = (take("value"), take("index"), take("parent"), take("page"));
    let target = || match strings(on.as_ref(), "on")?.as_slice() {
        ["doc"] => Ok(Target::Doc),
        ["page", id] => Ok(Target::Page(id.to_string())),
        ["node", id] => Ok(Target::Node(id.to_string())),
        ["variable", id] => Ok(Target::Variable(id.to_string())),
        ["collection", id] => Ok(Target::Collection(id.to_string())),
        _ => Err("an unknown target".to_string()),
    };
    let list = || match strings(list.as_ref(), "list")?.as_slice() {
        ["pages"] => Ok(List::Pages),
        ["nodes", page] => Ok(List::Nodes(page.to_string())),
        ["variables"] => Ok(List::Variables),
        ["collections"] => Ok(List::Collections),
        _ => Err("an unknown list".to_string()),
    };
    let path = || -> Result<Vec<Key>, String> {
        let Some(Value::Arr(steps)) = &path else { return Err("path is a list".into()) };
        steps.iter().map(|s| match s {
            Value::Str(n) => Ok(Key::Name(n.clone())),
            s => place(s).map(Key::Index),
        }).collect()
    };
    let id = || string_of(id.as_ref()).map(str::to_string).ok_or("id is a string");
    let index = index.as_ref().map(place).transpose()?;
    let optional = |v: &Option<Value>| string_of(v.as_ref()).map(str::to_string);
    Ok(match string_of(op.as_ref()) {
        Some("set") => Command::Set { on: target()?, path: path()?, value: value.ok_or("set needs a value")? },
        Some("remove") => Command::Remove { on: target()?, path: path()? },
        Some("insert") => Command::Insert { list: list()?, index, value: value.ok_or("insert needs a value")? },
        Some("delete") => Command::Delete { list: list()?, id: id()? },
        Some("reorder") => Command::Reorder { list: list()?, id: id()?, index: index.ok_or("reorder needs an index")? },
        Some("move") => Command::Move { id: id()?, parent: optional(&parent), page: optional(&page), index },
        _ => return Err("an unknown command".into()),
    })
}

/// Commands from JSON text: a list of objects in the diff's vocabulary, with `move` and without the places a diff carries.
pub fn parse_commands(source: &str) -> Result<Vec<Command>, String> {
    let Value::Arr(items) = json::parse(source)? else { return Err("commands are a list".into()) };
    items.into_iter().map(|item| match item {
        Value::Obj(object) => command_of(object),
        _ => Err("a command is an object".into()),
    }).collect()
}
