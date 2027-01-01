//! Incremental Play Compiler (Fase 8):
//! Compiles a `Document` page into a keyed DOM/CSS snapshot and emits minimal
//! `PlayPatch` diffs on subsequent edits so Play mode never rebuilds the whole tree.

use midas_core::document::{Document, Node};
use midas_core::json::Value as RawValue;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayNodeSnapshot {
    pub id: String,
    pub parent_id: Option<String>,
    pub tag: String,
    pub styles: BTreeMap<String, String>,
    pub text: Option<String>,
    pub order: usize,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum PlayPatch {
    Insert { node: PlayNodeSnapshot },
    Remove { id: String },
    UpdateStyle { id: String, styles: BTreeMap<String, String> },
    UpdateText { id: String, text: String },
    Move { id: String, parent_id: Option<String>, order: usize },
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaySnapshot {
    pub page_id: String,
    pub nodes: BTreeMap<String, PlayNodeSnapshot>,
    pub order: Vec<String>,
}

fn node_styles(n: &Node) -> BTreeMap<String, String> {
    let mut s = BTreeMap::new();
    s.insert("position".into(), "absolute".into());
    if let Some(x) = n.x {
        s.insert("left".into(), format!("{x:.2}px"));
    }
    if let Some(y) = n.y {
        s.insert("top".into(), format!("{y:.2}px"));
    }
    if let Some(w) = n.w {
        s.insert("width".into(), format!("{w:.2}px"));
    }
    if let Some(h) = n.h {
        s.insert("height".into(), format!("{h:.2}px"));
    }
    if let Some(r) = n.radius {
        if r > 0.0 {
            s.insert("border-radius".into(), format!("{r:.2}px"));
        }
    }
    if let Some(op) = n.opacity {
        if op < 1.0 {
            s.insert("opacity".into(), format!("{op:.3}"));
        }
    }
    if let Some(fill) = n.fill.as_deref() {
        if !fill.is_empty() && fill != "none" {
            if n.kind.as_deref() == Some("text") {
                s.insert("color".into(), fill.to_string());
            } else {
                s.insert("background".into(), fill.to_string());
            }
        }
    }
    if let Some(layout) = n.layout.as_deref() {
        match layout {
            "vertical" => {
                s.insert("display".into(), "flex".into());
                s.insert("flex-direction".into(), "column".into());
            }
            "horizontal" => {
                s.insert("display".into(), "flex".into());
                s.insert("flex-direction".into(), "row".into());
            }
            "grid" => {
                s.insert("display".into(), "grid".into());
            }
            _ => {}
        }
    }
    if let Some(gap) = n.gap {
        if gap > 0.0 {
            s.insert("gap".into(), format!("{gap:.2}px"));
        }
    }
    if n.visible == Some(false) {
        s.insert("display".into(), "none".into());
    }
    s
}

fn node_text(n: &Node) -> Option<String> {
    if n.kind.as_deref() == Some("text") {
        n.text.clone().or_else(|| match n.other("text") {
            Some(RawValue::Str(s)) => Some(s.clone()),
            _ => None,
        })
    } else {
        None
    }
}

/// Compiles one page of `doc` into a keyed `PlaySnapshot`.
pub fn compile_play_snapshot(doc: &Document, page_id: &str) -> Result<PlaySnapshot, String> {
    let page = doc
        .pages
        .iter()
        .flatten()
        .find(|p| p.id.as_deref() == Some(page_id))
        .ok_or_else(|| format!("page '{page_id}' not found"))?;
    let mut nodes = BTreeMap::new();
    let mut order = Vec::new();
    for (idx, n) in page.nodes.as_deref().unwrap_or(&[]).iter().enumerate() {
        let Some(id) = n.id.clone() else {
            continue;
        };
        let tag = match n.kind.as_deref() {
            Some("text") => "span",
            _ => "div",
        }
        .to_string();
        let snap = PlayNodeSnapshot {
            id: id.clone(),
            parent_id: n.parent_id.as_ref().and_then(|p| p.clone()),
            tag,
            styles: node_styles(n),
            text: node_text(n),
            order: idx,
        };
        order.push(id.clone());
        nodes.insert(id, snap);
    }
    Ok(PlaySnapshot {
        page_id: page_id.to_string(),
        nodes,
        order,
    })
}

/// Computes the minimal incremental `PlayPatch` list transforming `prev` into `next`.
pub fn diff_play_snapshots(prev: &PlaySnapshot, next: &PlaySnapshot) -> Vec<PlayPatch> {
    let mut patches = Vec::new();

    for id in prev.nodes.keys() {
        if !next.nodes.contains_key(id) {
            patches.push(PlayPatch::Remove { id: id.clone() });
        }
    }

    let mut seen: BTreeSet<&str> = BTreeSet::new();
    for id in &next.order {
        seen.insert(id.as_str());
        let n = &next.nodes[id];
        match prev.nodes.get(id) {
            None => patches.push(PlayPatch::Insert { node: n.clone() }),
            Some(p) => {
                if p.parent_id != n.parent_id || p.order != n.order {
                    patches.push(PlayPatch::Move {
                        id: id.clone(),
                        parent_id: n.parent_id.clone(),
                        order: n.order,
                    });
                }
                let mut changed_styles = BTreeMap::new();
                for (k, v) in &n.styles {
                    if p.styles.get(k) != Some(v) {
                        changed_styles.insert(k.clone(), v.clone());
                    }
                }
                for k in p.styles.keys() {
                    if !n.styles.contains_key(k) {
                        changed_styles.insert(k.clone(), String::new());
                    }
                }
                if !changed_styles.is_empty() {
                    patches.push(PlayPatch::UpdateStyle {
                        id: id.clone(),
                        styles: changed_styles,
                    });
                }
                if p.text != n.text {
                    patches.push(PlayPatch::UpdateText {
                        id: id.clone(),
                        text: n.text.clone().unwrap_or_default(),
                    });
                }
            }
        }
    }
    let _ = seen;
    patches
}

/// Stateful incremental Play compiler caching the previous snapshot per page.
#[derive(Debug, Default)]
pub struct IncrementalPlayCompiler {
    cache: BTreeMap<String, PlaySnapshot>,
}

impl IncrementalPlayCompiler {
    pub fn new() -> Self {
        Self::default()
    }

    /// Compiles `page_id` incrementally, returning only the patches since the last call.
    pub fn compile_delta(&mut self, doc: &Document, page_id: &str) -> Result<Vec<PlayPatch>, String> {
        let next = compile_play_snapshot(doc, page_id)?;
        let patches = match self.cache.get(page_id) {
            Some(prev) => diff_play_snapshots(prev, &next),
            None => next
                .order
                .iter()
                .map(|id| PlayPatch::Insert {
                    node: next.nodes[id].clone(),
                })
                .collect(),
        };
        self.cache.insert(page_id.to_string(), next);
        Ok(patches)
    }

    pub fn cached_count(&self, page_id: &str) -> usize {
        self.cache.get(page_id).map(|s| s.nodes.len()).unwrap_or(0)
    }

    pub fn clear(&mut self) {
        self.cache.clear();
    }
}
