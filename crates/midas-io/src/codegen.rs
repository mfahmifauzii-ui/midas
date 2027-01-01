//! Multi-target code exporters: HTML, CSS, Tailwind, React/TSX (`forwardRef`), SwiftUI, and W3C DTCG tokens.

use midas_core::document::{Document, Node, Record};
use midas_core::json::{stringify, Value as RawValue};
use serde_json::{json, Map, Value};

fn raw_str<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    match node.other(key) {
        Some(RawValue::Str(s)) => Some(s.as_str()),
        _ => None,
    }
}

fn fill_of(node: &Node) -> Option<&str> {
    if let Some(s) = node.fill.as_deref().or_else(|| raw_str(node, "fill")) {
        if !s.is_empty() && s != "none" {
            return Some(s);
        }
    }
    if let Some(fills) = node.fills.as_deref() {
        for f in fills.iter().rev() {
            if let RawValue::Obj(m) = f {
                if let Some(RawValue::Str(c)) = m.get("color") {
                    return Some(c.as_str());
                }
            }
        }
    }
    None
}

fn sanitize_ident(name: &str) -> String {
    let mut out = String::new();
    let mut cap = true;
    for ch in name.chars() {
        if ch.is_ascii_alphanumeric() {
            if cap {
                out.push(ch.to_ascii_uppercase());
                cap = false;
            } else {
                out.push(ch);
            }
        } else {
            cap = true;
        }
    }
    if out.is_empty() {
        "MidasComponent".into()
    } else {
        out
    }
}

fn first_page_nodes<'a>(doc: &'a Document, page_id: Option<&str>) -> Result<(&'a str, &'a [Node]), String> {
    let pages = doc.pages.as_deref().ok_or("document has no pages")?;
    let page = match page_id {
        Some(pid) => pages
            .iter()
            .find(|p| p.id.as_deref() == Some(pid))
            .ok_or_else(|| format!("page '{pid}' not found"))?,
        None => pages.first().ok_or("document has no pages")?,
    };
    Ok((
        page.name.as_deref().unwrap_or("Page"),
        page.nodes.as_deref().unwrap_or(&[]),
    ))
}

/// Exports a standalone semantic HTML document.
pub fn export_html(doc: &Document, page_id: Option<&str>) -> Result<String, String> {
    let (title, nodes) = first_page_nodes(doc, page_id)?;
    let mut body = String::new();
    for n in nodes {
        let id = n.id.as_deref().unwrap_or("layer");
        let cls = format!("midas-{id}");
        if n.kind.as_deref() == Some("text") {
            let txt = n.text.as_deref().or_else(|| raw_str(n, "text")).unwrap_or("");
            body.push_str(&format!("  <p class=\"{cls}\">{txt}</p>\n"));
        } else {
            body.push_str(&format!("  <div class=\"{cls}\" data-name=\"{}\"></div>\n", n.name.as_deref().unwrap_or(id)));
        }
    }
    Ok(format!(
        "<!doctype html>\n<html lang=\"en\">\n<head><meta charset=\"utf-8\"><title>{title}</title></head>\n<body>\n{body}</body>\n</html>\n"
    ))
}

/// Exports CSS rules using dimensions, layout, radius, and fills.
pub fn export_css(doc: &Document, page_id: Option<&str>) -> Result<String, String> {
    let (_, nodes) = first_page_nodes(doc, page_id)?;
    let mut out = String::new();
    for n in nodes {
        let id = n.id.as_deref().unwrap_or("layer");
        out.push_str(&format!(".midas-{id} {{\n"));
        if let Some(w) = n.w {
            out.push_str(&format!("  width: {w:.0}px;\n"));
        }
        if let Some(h) = n.h {
            out.push_str(&format!("  height: {h:.0}px;\n"));
        }
        if let Some(r) = n.radius {
            if r > 0.0 {
                out.push_str(&format!("  border-radius: {r:.0}px;\n"));
            }
        }
        if let Some(layout) = n.layout.as_deref().or_else(|| raw_str(n, "layout")) {
            match layout {
                "vertical" => out.push_str("  display: flex;\n  flex-direction: column;\n"),
                "horizontal" => out.push_str("  display: flex;\n  flex-direction: row;\n"),
                "grid" => out.push_str("  display: grid;\n"),
                _ => {}
            }
        }
        if let Some(gap) = n.gap {
            if gap > 0.0 {
                out.push_str(&format!("  gap: {gap:.0}px;\n"));
            }
        }
        if let Some(fill) = fill_of(n) {
            if n.kind.as_deref() == Some("text") {
                out.push_str(&format!("  color: {fill};\n"));
            } else {
                out.push_str(&format!("  background: {fill};\n"));
            }
        }
        out.push_str("}\n");
    }
    Ok(out)
}

/// Exports HTML/JSX markup using Tailwind utility classes.
pub fn export_tailwind(doc: &Document, page_id: Option<&str>) -> Result<String, String> {
    let (_, nodes) = first_page_nodes(doc, page_id)?;
    let mut out = String::from("<div className=\"relative\">\n");
    for n in nodes {
        let mut cls = Vec::new();
        if let Some(layout) = n.layout.as_deref().or_else(|| raw_str(n, "layout")) {
            match layout {
                "vertical" => cls.extend(["flex", "flex-col"]),
                "horizontal" => cls.push("flex"),
                "grid" => cls.push("grid"),
                _ => {}
            }
        }
        let gap_s = n.gap.filter(|g| *g > 0.0).map(|g| format!("gap-[{g:.0}px]"));
        let r_s = n.radius.filter(|r| *r > 0.0).map(|r| format!("rounded-[{r:.0}px]"));
        let w_s = n.w.map(|w| format!("w-[{w:.0}px]"));
        let h_s = n.h.map(|h| format!("h-[{h:.0}px]"));
        let fill_s = fill_of(n).map(|f| {
            if n.kind.as_deref() == Some("text") {
                format!("text-[{f}]")
            } else {
                format!("bg-[{f}]")
            }
        });
        let joined: Vec<&str> = cls
            .into_iter()
            .chain(gap_s.as_deref())
            .chain(r_s.as_deref())
            .chain(w_s.as_deref())
            .chain(h_s.as_deref())
            .chain(fill_s.as_deref())
            .collect();
        if n.kind.as_deref() == Some("text") {
            let txt = n.text.as_deref().or_else(|| raw_str(n, "text")).unwrap_or("");
            out.push_str(&format!("  <p className=\"{}\">{txt}</p>\n", joined.join(" ")));
        } else {
            out.push_str(&format!("  <div className=\"{}\" />\n", joined.join(" ")));
        }
    }
    out.push_str("</div>\n");
    Ok(out)
}

/// Exports a typed React/TSX component using `React.forwardRef`.
pub fn export_react_tsx(doc: &Document, page_id: Option<&str>, component_name: Option<&str>) -> Result<String, String> {
    let (page_name, _) = first_page_nodes(doc, page_id)?;
    let name = sanitize_ident(component_name.unwrap_or(page_name));
    let body = export_tailwind(doc, page_id)?;
    let indented = body
        .lines()
        .map(|l| format!("      {l}"))
        .collect::<Vec<_>>()
        .join("\n");
    Ok(format!(
        "import * as React from 'react';\n\nexport interface {name}Props extends React.HTMLAttributes<HTMLDivElement> {{}}\n\nexport const {name} = React.forwardRef<HTMLDivElement, {name}Props>(\n  ({{ className, ...props }}, ref) => (\n    <div ref={{ref}} className={{className}} {{...props}}>\n{indented}\n    </div>\n  )\n);\n{name}.displayName = '{name}';\n"
    ))
}

/// Exports a native SwiftUI `View` struct.
pub fn export_swiftui(doc: &Document, page_id: Option<&str>, struct_name: Option<&str>) -> Result<String, String> {
    let (page_name, nodes) = first_page_nodes(doc, page_id)?;
    let name = sanitize_ident(struct_name.unwrap_or(page_name));
    let mut lines = Vec::new();
    for n in nodes {
        if n.kind.as_deref() == Some("text") {
            let txt = n.text.as_deref().or_else(|| raw_str(n, "text")).unwrap_or("").replace('"', "\\\"");
            lines.push(format!("            Text(\"{txt}\")"));
        } else {
            let r = n.radius.unwrap_or(0.0);
            let w = n.w.unwrap_or(100.0);
            let h = n.h.unwrap_or(60.0);
            lines.push(format!(
                "            RoundedRectangle(cornerRadius: {r:.0}).frame(width: {w:.0}, height: {h:.0})"
            ));
        }
    }
    let inner = if lines.is_empty() {
        "            EmptyView()".to_string()
    } else {
        lines.join("\n")
    };
    Ok(format!(
        "import SwiftUI\n\npublic struct {name}: View {{\n    public init() {{}}\n\n    public var body: some View {{\n        VStack(alignment: .leading, spacing: 8) {{\n{inner}\n        }}\n    }}\n}}\n"
    ))
}

/// Exports W3C DTCG JSON design tokens (`$type`, `$value`) from document `variables`.
pub fn export_dtcg_tokens(doc: &Document) -> String {
    let mut root = Map::new();
    root.insert("$schema".into(), json!("https://design-tokens.github.io/community-group/format/"));
    if let Some(vars_raw) = doc.member("variables") {
        let vars: Value = serde_json::from_str(&stringify(&vars_raw, 0)).unwrap_or(Value::Null);
        let collections = vars
            .get("collections")
            .and_then(|v| v.as_array())
            .cloned()
            .unwrap_or_default();
        let items = vars
            .get("items")
            .and_then(|v| v.as_array())
            .cloned()
            .unwrap_or_default();
        let mut col_names = Map::new();
        for col in &collections {
            if let (Some(id), Some(name)) = (
                col.get("id").and_then(|v| v.as_str()),
                col.get("name").and_then(|v| v.as_str()),
            ) {
                col_names.insert(id.to_string(), json!(name));
            }
        }
        for item in &items {
            let name = item.get("name").and_then(|v| v.as_str()).unwrap_or("token");
            let col_id = item.get("collectionId").and_then(|v| v.as_str()).unwrap_or("default");
            let col_name = col_names
                .get(col_id)
                .and_then(|v| v.as_str())
                .unwrap_or(col_id)
                .to_string();
            let raw_type = item.get("type").and_then(|v| v.as_str()).unwrap_or("string");
            let dtcg_type = match raw_type {
                "color" => "color",
                "number" | "float" => "dimension",
                "duration" => "duration",
                "fontFamily" => "fontFamily",
                _ => "other",
            };
            let first_val = item
                .get("valuesByMode")
                .and_then(|m| m.as_object())
                .and_then(|m| m.values().next())
                .cloned()
                .unwrap_or(Value::Null);
            let group = root
                .entry(col_name)
                .or_insert_with(|| Value::Object(Map::new()));
            if let Value::Object(g) = group {
                g.insert(
                    name.to_string(),
                    json!({
                        "$type": dtcg_type,
                        "$value": first_val,
                    }),
                );
            }
        }
    }
    serde_json::to_string_pretty(&Value::Object(root)).unwrap_or_else(|_| "{}".into())
}
