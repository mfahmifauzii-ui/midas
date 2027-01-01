//! Incremental commit scope and component sync (Fase 1d): tracks dirty subtrees from applied ops
//! so a plain edit never scans or syncs the whole page.
use crate::document::{Document, Node};
use crate::edit::{Command, Key, List, Op, Target};
use crate::json::Value;
use std::collections::{BTreeSet, HashMap, HashSet};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CommitScope {
    pub affects_components: bool,
    pub dirty_roots: Vec<String>,
    pub dirty_instances: Vec<String>,
}

/// Extract node ids touched by a slice of primitive diff ops.
pub fn touched_node_ids(ops: &[Op]) -> Vec<String> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();
    for op in ops {
        let id = match op {
            Op::Set { on: Target::Node(id), .. } | Op::Remove { on: Target::Node(id), .. } => Some(id.as_str()),
            Op::Insert { list: List::Nodes(_), value: Value::Obj(map), .. } => {
                map.get("id").and_then(|v| match v { Value::Str(s) => Some(s.as_str()), _ => None })
            }
            Op::Delete { list: List::Nodes(_), id, .. }
            | Op::Reorder { list: List::Nodes(_), id, .. } => Some(id.as_str()),
            _ => None,
        };
        if let Some(id) = id {
            if seen.insert(id) {
                out.push(id.to_string());
            }
        }
    }
    out
}

fn is_component_boundary(n: &Node) -> bool {
    n.component == Some(true)
        || matches!(n.other("componentSet"), Some(Value::Bool(true)))
        || n.is_instance == Some(true)
        || n.boolean_op.as_deref().is_some_and(|s| !s.is_empty())
}

fn node_parent_id(n: &Node) -> Option<&str> {
    n.parent_id.as_ref().and_then(|p| p.as_deref())
}

fn build_index<'a>(doc: &'a Document) -> HashMap<&'a str, &'a Node> {
    let mut map = HashMap::new();
    if let Some(pages) = &doc.pages {
        for page in pages {
            if let Some(nodes) = &page.nodes {
                for node in nodes {
                    if let Some(id) = node.id.as_deref() {
                        map.insert(id, node);
                    }
                }
            }
        }
    }
    map
}

/// Compute the minimal commit scope from the ids touched since the last sync.
pub fn compute_commit_scope(doc: &Document, dirty_ids: &[String]) -> CommitScope {
    if dirty_ids.is_empty() {
        return CommitScope { affects_components: false, dirty_roots: Vec::new(), dirty_instances: Vec::new() };
    }
    let by_id = build_index(doc);
    let mut dirty_roots = BTreeSet::new();
    let mut dirty_masters = BTreeSet::new();
    let mut dirty_instances = BTreeSet::new();
    let mut affects = false;

    for id in dirty_ids {
        let mut cur = by_id.get(id.as_str()).copied();
        let mut guard = 0usize;
        while let Some(node) = cur {
            if guard > 10_000 { break; }
            guard += 1;
            if is_component_boundary(node) {
                affects = true;
                if let Some(nid) = node.id.as_deref() {
                    dirty_roots.insert(nid.to_string());
                    if node.component == Some(true) {
                        dirty_masters.insert(nid.to_string());
                    }
                    if node.is_instance == Some(true) {
                        dirty_instances.insert(nid.to_string());
                    }
                }
                break;
            }
            cur = node_parent_id(node).and_then(|pid| by_id.get(pid).copied());
        }
    }

    if !dirty_masters.is_empty() {
        if let Some(pages) = &doc.pages {
            for page in pages {
                if let Some(nodes) = &page.nodes {
                    for node in nodes {
                        if node.is_instance == Some(true) {
                            if let (Some(src), Some(iid)) = (node.source_id.as_deref(), node.id.as_deref()) {
                                if dirty_masters.contains(src) {
                                    dirty_instances.insert(iid.to_string());
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    CommitScope {
        affects_components: affects,
        dirty_roots: dirty_roots.into_iter().collect(),
        dirty_instances: dirty_instances.into_iter().collect(),
    }
}

/// Visual/layout fields propagated from a dirty master to non-overridden instances.
const SYNC_KEYS: &[&str] = &["w", "h", "radius", "opacity", "visible", "gap", "padding", "fills", "stroke", "strokeWidth"];

fn has_override(node: &Node, key: &str) -> bool {
    node.overrides.as_ref().and_then(|v| match v {
        Value::Obj(map) => Some(map.contains_key(key)),
        _ => None,
    }).unwrap_or(false)
}

fn node_field(node: &Node, key: &str) -> Option<Value> {
    match key {
        "w" => node.w.map(Value::Num),
        "h" => node.h.map(Value::Num),
        "radius" => node.radius.map(Value::Num),
        "opacity" => node.opacity.map(Value::Num),
        "visible" => node.visible.map(Value::Bool),
        "gap" => node.gap.map(Value::Num),
        "padding" => node.padding.map(Value::Num),
        "fills" => node.fills.clone().map(Value::Arr),
        "stroke" => node.stroke.clone().map(Value::Str),
        "strokeWidth" => node.stroke_width.map(Value::Num),
        _ => node.other(key).cloned(),
    }
}

/// Produce `Command::Set` commands that sync only instances of dirty masters.
pub fn plan_dirty_sync(doc: &Document, dirty_ids: &[String]) -> Vec<Command> {
    let scope = compute_commit_scope(doc, dirty_ids);
    if scope.dirty_instances.is_empty() {
        return Vec::new();
    }
    let by_id = build_index(doc);
    let mut cmds = Vec::new();
    for iid in &scope.dirty_instances {
        let Some(inst) = by_id.get(iid.as_str()).copied() else { continue };
        let Some(src_id) = inst.source_id.as_deref() else { continue };
        let Some(master) = by_id.get(src_id).copied() else { continue };
        for &key in SYNC_KEYS {
            if has_override(inst, key) {
                continue;
            }
            if let Some(mval) = node_field(master, key) {
                let ival = node_field(inst, key);
                if ival.as_ref() != Some(&mval) {
                    cmds.push(Command::Set {
                        on: Target::Node(iid.clone()),
                        path: vec![Key::Name(key.to_string())],
                        value: mval,
                    });
                }
            }
        }
    }
    cmds
}
