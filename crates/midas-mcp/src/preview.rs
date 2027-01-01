//! Numbered layer previews for unambiguous AI element referencing.
//! Assigns deterministic 1-based numbers (`#1`, `#2`, ...) in visual tree order
//! along with bounding box, type, name, and parent metadata.

use midas_core::document::{Document, Node};
use midas_core::json::Value as RawValue;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NumberedLayerItem {
    pub number: usize,
    pub badge: String,
    pub id: String,
    pub name: String,
    pub node_type: String,
    pub parent_id: Option<String>,
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
    pub depth: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NumberedPreview {
    pub page_id: String,
    pub total_layers: usize,
    pub items: Vec<NumberedLayerItem>,
    pub by_number: BTreeMap<String, String>,
    pub svg_overlay: String,
}

fn raw_str(node: &Node, key: &str) -> Option<String> {
    match node.other(key) {
        Some(RawValue::Str(s)) => Some(s.clone()),
        _ => None,
    }
}

fn escape_xml(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

/// Builds a numbered preview for a page (or a single root subtree `root_id`).
pub fn build_numbered_preview(
    doc: &Document,
    page_id: &str,
    root_id: Option<&str>,
    max_layers: usize,
) -> Result<NumberedPreview, String> {
    let page = doc
        .pages
        .iter()
        .flatten()
        .find(|p| p.id.as_deref() == Some(page_id))
        .ok_or_else(|| format!("page '{page_id}' not found"))?;
    let nodes = page.nodes.as_deref().unwrap_or(&[]);

    let mut children: BTreeMap<Option<&str>, Vec<&Node>> = BTreeMap::new();
    let mut by_id: BTreeMap<&str, &Node> = BTreeMap::new();
    for node in nodes {
        if let Some(id) = node.id.as_deref() {
            by_id.insert(id, node);
        }
        let pid = node.parent_id.as_ref().and_then(|p| p.as_deref());
        children.entry(pid).or_default().push(node);
    }

    let mut items = Vec::new();
    let mut by_number = BTreeMap::new();
    let limit = max_layers.max(1);

    fn walk<'a>(
        node: &'a Node,
        depth: usize,
        offset_x: f64,
        offset_y: f64,
        limit: usize,
        children: &BTreeMap<Option<&'a str>, Vec<&'a Node>>,
        items: &mut Vec<NumberedLayerItem>,
        by_number: &mut BTreeMap<String, String>,
    ) {
        if items.len() >= limit || node.visible == Some(false) {
            return;
        }
        let abs_x = offset_x + node.x.unwrap_or(0.0);
        let abs_y = offset_y + node.y.unwrap_or(0.0);
        let w = node.w.unwrap_or(0.0);
        let h = node.h.unwrap_or(0.0);
        let number = items.len() + 1;
        let badge = format!("#{number}");
        let id = node.id.clone().unwrap_or_else(|| format!("anon-{number}"));
        let node_type = node.kind.clone().unwrap_or_else(|| "frame".into());
        let name = node.name.clone().unwrap_or_else(|| id.clone());
        let text = if node_type == "text" {
            raw_str(node, "text")
        } else {
            None
        };
        by_number.insert(number.to_string(), id.clone());
        items.push(NumberedLayerItem {
            number,
            badge,
            id,
            name,
            node_type,
            parent_id: node.parent_id.as_ref().and_then(|p| p.clone()),
            x: abs_x,
            y: abs_y,
            w,
            h,
            depth,
            text,
        });
        if let Some(nid) = node.id.as_deref() {
            if let Some(kids) = children.get(&Some(nid)) {
                for kid in kids {
                    walk(kid, depth + 1, abs_x, abs_y, limit, children, items, by_number);
                    if items.len() >= limit {
                        break;
                    }
                }
            }
        }
    }

    if let Some(rid) = root_id {
        let root = by_id
            .get(rid)
            .ok_or_else(|| format!("layer '{rid}' not found on page '{page_id}'"))?;
        walk(root, 0, 0.0, 0.0, limit, &children, &mut items, &mut by_number);
    } else if let Some(roots) = children.get(&None) {
        for root in roots {
            walk(root, 0, 0.0, 0.0, limit, &children, &mut items, &mut by_number);
            if items.len() >= limit {
                break;
            }
        }
    }

    let mut min_x = f64::INFINITY;
    let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY;
    let mut max_y = f64::NEG_INFINITY;
    for item in &items {
        min_x = min_x.min(item.x);
        min_y = min_y.min(item.y);
        max_x = max_x.max(item.x + item.w.max(1.0));
        max_y = max_y.max(item.y + item.h.max(1.0));
    }
    if !min_x.is_finite() {
        min_x = 0.0;
        min_y = 0.0;
        max_x = 100.0;
        max_y = 100.0;
    }
    let pad = 24.0;
    let vb_x = min_x - pad;
    let vb_y = min_y - pad;
    let vb_w = (max_x - min_x + pad * 2.0).max(1.0);
    let vb_h = (max_y - min_y + pad * 2.0).max(1.0);

    let mut svg = format!(
        r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x:.1} {vb_y:.1} {vb_w:.1} {vb_h:.1}">"##
    );
    for item in &items {
        let label = escape_xml(&item.badge);
        let bw = (item.badge.len() as f64 * 7.0 + 10.0).max(24.0);
        svg.push_str(&format!(
            r##"<g data-layer-id="{id}" data-number="{n}"><rect x="{x:.1}" y="{y:.1}" width="{w:.1}" height="{h:.1}" fill="none" stroke="#1677ff" stroke-width="1" stroke-dasharray="3 2"/><rect x="{x:.1}" y="{by:.1}" width="{bw:.1}" height="16" rx="4" fill="#1677ff"/><text x="{tx:.1}" y="{ty:.1}" font-family="Inter, sans-serif" font-size="10" font-weight="600" fill="#ffffff">{label}</text></g>"##,
            id = escape_xml(&item.id),
            n = item.number,
            x = item.x,
            y = item.y,
            w = item.w.max(1.0),
            h = item.h.max(1.0),
            by = item.y - 16.0,
            bw = bw,
            tx = item.x + 5.0,
            ty = item.y - 4.5,
            label = label,
        ));
    }
    svg.push_str("</svg>");

    Ok(NumberedPreview {
        page_id: page_id.to_string(),
        total_layers: items.len(),
        items,
        by_number,
        svg_overlay: svg,
    })
}
