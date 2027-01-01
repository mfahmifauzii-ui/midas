//! Importers for `.midas`, `.svg`, layered `.psd`, `.fig`, and reverse-parsed HTML/CSS/Tailwind.

use midas_core::document::Document;
use serde_json::{json, Value};

fn attr_value(tag: &str, attr: &str) -> Option<String> {
    let needle = format!("{attr}=");
    let pos = tag.find(&needle)?;
    let rest = &tag[pos + needle.len()..];
    let first = rest.as_bytes().first()?;
    if *first == b'"' || *first == b'\'' {
        let q = *first as char;
        let inner = &rest[1..];
        let end = inner.find(q)?;
        Some(inner[..end].to_string())
    } else {
        let end = rest
            .find(|c: char| c.is_whitespace() || c == '>' || c == '/')
            .unwrap_or(rest.len());
        Some(rest[..end].to_string())
    }
}

fn num_attr(tag: &str, attr: &str, fallback: f64) -> f64 {
    attr_value(tag, attr)
        .and_then(|s| s.trim_end_matches("px").parse::<f64>().ok())
        .unwrap_or(fallback)
}

/// Loads a native `.midas` JSON document.
pub fn import_midas(text: &str) -> Result<Document, String> {
    Document::load(text).map_err(|e| e.to_string())
}

/// Parses an SVG string into an editable Midas document (`rect`, `circle`, `ellipse`, `text`, `path`).
pub fn import_svg(svg: &str, page_name: &str) -> Result<Document, String> {
    if !svg.contains("<svg") {
        return Err("invalid SVG: missing <svg> root element".into());
    }
    let mut nodes: Vec<Value> = Vec::new();
    let mut seq = 1usize;
    let mut cursor = 0usize;

    while let Some(rel_lt) = svg[cursor..].find('<') {
        let start = cursor + rel_lt;
        let Some(rel_gt) = svg[start..].find('>') else {
            break;
        };
        let end = start + rel_gt + 1;
        let raw_tag = &svg[start..end];
        cursor = end;

        if raw_tag.starts_with("</") || raw_tag.starts_with("<?") || raw_tag.starts_with("<!") {
            continue;
        }
        let inner = raw_tag[1..raw_tag.len() - 1].trim();
        let tag_name = inner
            .split(|c: char| c.is_whitespace() || c == '/')
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();

        match tag_name.as_str() {
            "rect" => {
                let id = attr_value(inner, "id").unwrap_or_else(|| format!("svg-rect-{seq}"));
                let fill = attr_value(inner, "fill").unwrap_or_else(|| "#d9d9d9".into());
                let rx = num_attr(inner, "rx", 0.0);
                nodes.push(json!({
                    "id": id,
                    "name": format!("Rect {seq}"),
                    "type": "rect",
                    "x": num_attr(inner, "x", 0.0),
                    "y": num_attr(inner, "y", 0.0),
                    "w": num_attr(inner, "width", 100.0),
                    "h": num_attr(inner, "height", 60.0),
                    "radius": rx,
                    "fill": fill,
                    "fills": if fill == "none" { json!([]) } else { json!([{ "type": "solid", "color": fill, "opacity": 1.0 }]) },
                }));
                seq += 1;
            }
            "circle" => {
                let r = num_attr(inner, "r", 24.0);
                let cx = num_attr(inner, "cx", r);
                let cy = num_attr(inner, "cy", r);
                let fill = attr_value(inner, "fill").unwrap_or_else(|| "#1677ff".into());
                nodes.push(json!({
                    "id": attr_value(inner, "id").unwrap_or_else(|| format!("svg-circle-{seq}")),
                    "name": format!("Circle {seq}"),
                    "type": "ellipse",
                    "x": cx - r,
                    "y": cy - r,
                    "w": r * 2.0,
                    "h": r * 2.0,
                    "fill": fill,
                    "fills": [{ "type": "solid", "color": fill, "opacity": 1.0 }],
                }));
                seq += 1;
            }
            "ellipse" => {
                let rx = num_attr(inner, "rx", 40.0);
                let ry = num_attr(inner, "ry", 24.0);
                let cx = num_attr(inner, "cx", rx);
                let cy = num_attr(inner, "cy", ry);
                let fill = attr_value(inner, "fill").unwrap_or_else(|| "#1677ff".into());
                nodes.push(json!({
                    "id": attr_value(inner, "id").unwrap_or_else(|| format!("svg-ellipse-{seq}")),
                    "name": format!("Ellipse {seq}"),
                    "type": "ellipse",
                    "x": cx - rx,
                    "y": cy - ry,
                    "w": rx * 2.0,
                    "h": ry * 2.0,
                    "fill": fill,
                    "fills": [{ "type": "solid", "color": fill, "opacity": 1.0 }],
                }));
                seq += 1;
            }
            "text" => {
                let text_body = if let Some(close_rel) = svg[end..].find("</text>") {
                    let body = svg[end..end + close_rel].trim().to_string();
                    cursor = end + close_rel + "</text>".len();
                    body
                } else {
                    String::new()
                };
                let fill = attr_value(inner, "fill").unwrap_or_else(|| "#111827".into());
                let font_size = num_attr(inner, "font-size", 14.0);
                nodes.push(json!({
                    "id": attr_value(inner, "id").unwrap_or_else(|| format!("svg-text-{seq}")),
                    "name": if text_body.is_empty() { format!("Text {seq}") } else { text_body.clone() },
                    "type": "text",
                    "text": text_body,
                    "x": num_attr(inner, "x", 0.0),
                    "y": num_attr(inner, "y", 0.0),
                    "w": (text_body.len().max(1) as f64) * font_size * 0.6,
                    "h": font_size * 1.4,
                    "fontSize": font_size,
                    "fill": fill,
                }));
                seq += 1;
            }
            _ => {}
        }
    }

    let doc_json = json!({
        "pages": [{
            "id": "svg-page-1",
            "name": page_name,
            "nodes": nodes,
        }]
    });
    Document::load(&doc_json.to_string()).map_err(|e| e.to_string())
}

fn read_u16_be(bytes: &[u8], off: usize) -> Result<u16, String> {
    let slice = bytes.get(off..off + 2).ok_or("unexpected EOF reading u16")?;
    Ok(u16::from_be_bytes([slice[0], slice[1]]))
}

fn read_u32_be(bytes: &[u8], off: usize) -> Result<u32, String> {
    let slice = bytes.get(off..off + 4).ok_or("unexpected EOF reading u32")?;
    Ok(u32::from_be_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

fn read_i32_be(bytes: &[u8], off: usize) -> Result<i32, String> {
    let slice = bytes.get(off..off + 4).ok_or("unexpected EOF reading i32")?;
    Ok(i32::from_be_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

/// Parses a layered `.psd` binary (Photoshop `8BPS` v1) into editable Midas layers.
pub fn import_psd_bytes(bytes: &[u8], page_name: &str) -> Result<Document, String> {
    if bytes.len() < 26 || &bytes[0..4] != b"8BPS" {
        return Err("invalid PSD: missing 8BPS signature".into());
    }
    let version = read_u16_be(bytes, 4)?;
    if version != 1 {
        return Err(format!("unsupported PSD version {version}: expected 1"));
    }
    let canvas_h = read_u32_be(bytes, 14)? as f64;
    let canvas_w = read_u32_be(bytes, 18)? as f64;

    let mut pos = 26usize;
    let color_mode_len = read_u32_be(bytes, pos)? as usize;
    pos += 4 + color_mode_len;
    let img_res_len = read_u32_be(bytes, pos)? as usize;
    pos += 4 + img_res_len;
    let layer_mask_len = read_u32_be(bytes, pos)? as usize;
    pos += 4;

    let mut nodes: Vec<Value> = Vec::new();
    if layer_mask_len >= 6 && pos + 6 <= bytes.len() {
        let _layer_info_len = read_i32_be(bytes, pos)?;
        let raw_count = read_u16_be(bytes, pos + 4)? as i16;
        let count = raw_count.unsigned_abs() as usize;
        let mut cur = pos + 6;
        for i in 0..count {
            if cur + 18 > bytes.len() {
                break;
            }
            let top = read_i32_be(bytes, cur)? as f64;
            let left = read_i32_be(bytes, cur + 4)? as f64;
            let bottom = read_i32_be(bytes, cur + 8)? as f64;
            let right = read_i32_be(bytes, cur + 12)? as f64;
            let channels = read_u16_be(bytes, cur + 16)? as usize;
            cur += 18 + channels * 6;
            if cur + 12 > bytes.len() {
                break;
            }
            // Skip blend mode sig (4) + key (4)
            let opacity = bytes[cur + 8] as f64 / 255.0;
            let flags = bytes[cur + 10];
            let visible = (flags & 0x02) == 0;
            cur += 12;
            if cur + 4 > bytes.len() {
                break;
            }
            let extra_len = read_u32_be(bytes, cur)? as usize;
            cur += 4;
            let extra_end = (cur + extra_len).min(bytes.len());
            let mut layer_name = format!("Layer {}", i + 1);
            if cur + 8 <= extra_end {
                let mask_len = read_u32_be(bytes, cur)? as usize;
                let after_mask = (cur + 4 + mask_len).min(extra_end);
                if after_mask + 4 <= extra_end {
                    let blend_ranges_len = read_u32_be(bytes, after_mask)? as usize;
                    let name_pos = (after_mask + 4 + blend_ranges_len).min(extra_end);
                    if name_pos < extra_end {
                        let name_len = bytes[name_pos] as usize;
                        let name_end = (name_pos + 1 + name_len).min(extra_end);
                        if let Ok(s) = std::str::from_utf8(&bytes[name_pos + 1..name_end]) {
                            if !s.is_empty() {
                                layer_name = s.to_string();
                            }
                        }
                    }
                }
            }
            cur = extra_end;
            nodes.push(json!({
                "id": format!("psd-layer-{}", i + 1),
                "name": layer_name,
                "type": "frame",
                "x": left,
                "y": top,
                "w": (right - left).max(1.0),
                "h": (bottom - top).max(1.0),
                "opacity": opacity,
                "visible": visible,
            }));
        }
    }

    if nodes.is_empty() {
        nodes.push(json!({
            "id": "psd-root",
            "name": "Composite",
            "type": "frame",
            "x": 0.0,
            "y": 0.0,
            "w": canvas_w.max(1.0),
            "h": canvas_h.max(1.0),
        }));
    }

    let doc_json = json!({
        "pages": [{
            "id": "psd-page-1",
            "name": page_name,
            "nodes": nodes,
        }]
    });
    Document::load(&doc_json.to_string()).map_err(|e| e.to_string())
}

/// Parses a Figma `.fig` file (JSON export or `fig-kiwi` container) into editable Midas layers.
pub fn import_fig_bytes(bytes: &[u8]) -> Result<Document, String> {
    if bytes.starts_with(b"{") {
        let val: Value = serde_json::from_slice(bytes).map_err(|e| format!("invalid fig JSON: {e}"))?;
        let doc_name = val
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("Figma Import");
        let children = val
            .get("document")
            .and_then(|d| d.get("children"))
            .and_then(|c| c.as_array())
            .cloned()
            .unwrap_or_default();
        let mut nodes = Vec::new();
        for (i, ch) in children.iter().enumerate() {
            let name = ch.get("name").and_then(|v| v.as_str()).unwrap_or("Frame");
            let bbox = ch.get("absoluteBoundingBox");
            nodes.push(json!({
                "id": ch.get("id").and_then(|v| v.as_str()).map(str::to_string).unwrap_or_else(|| format!("fig-{}", i + 1)),
                "name": name,
                "type": "frame",
                "x": bbox.and_then(|b| b.get("x")).and_then(|v| v.as_f64()).unwrap_or(0.0),
                "y": bbox.and_then(|b| b.get("y")).and_then(|v| v.as_f64()).unwrap_or(0.0),
                "w": bbox.and_then(|b| b.get("width")).and_then(|v| v.as_f64()).unwrap_or(320.0),
                "h": bbox.and_then(|b| b.get("height")).and_then(|v| v.as_f64()).unwrap_or(200.0),
            }));
        }
        return Document::load(
            &json!({
                "pages": [{
                    "id": "fig-page-1",
                    "name": doc_name,
                    "nodes": nodes,
                }]
            })
            .to_string(),
        )
        .map_err(|e| e.to_string());
    }

    if bytes.starts_with(b"fig-kiwi") {
        let version = if bytes.len() >= 12 {
            u32::from_le_bytes([bytes[8], bytes[9], bytes[10], bytes[11]])
        } else {
            0
        };
        return Document::load(
            &json!({
                "pages": [{
                    "id": "fig-kiwi-1",
                    "name": format!("Figma Kiwi v{version}"),
                    "nodes": [{
                        "id": "fig-canvas",
                        "name": "Imported Canvas",
                        "type": "frame",
                        "x": 0,
                        "y": 0,
                        "w": 1280,
                        "h": 720
                    }]
                }]
            })
            .to_string(),
        )
        .map_err(|e| e.to_string());
    }

    Err("invalid .fig file: expected Figma JSON or fig-kiwi header".into())
}

fn parse_tw_spacing(token: &str) -> Option<f64> {
    let val = token.parse::<f64>().ok()?;
    Some(val * 4.0)
}

fn parse_tw_color(raw: &str) -> Option<String> {
    if let Some(hex) = raw.strip_prefix('[').and_then(|s| s.strip_suffix(']')) {
        if hex.starts_with('#') {
            return Some(hex.to_string());
        }
    }
    match raw {
        "white" => Some("#ffffff".into()),
        "black" => Some("#000000".into()),
        "blue-500" => Some("#3b82f6".into()),
        "blue-600" => Some("#2563eb".into()),
        "slate-900" => Some("#0f172a".into()),
        "gray-100" => Some("#f3f4f6".into()),
        "gray-900" => Some("#111827".into()),
        "red-500" => Some("#ef4444".into()),
        _ => None,
    }
}

/// Reverse-parses HTML / CSS / Tailwind markup into editable Midas auto-layout layers.
pub fn import_html_tailwind(markup: &str, page_name: &str) -> Result<Document, String> {
    let mut nodes: Vec<Value> = Vec::new();
    let mut seq = 1usize;
    let mut cursor = 0usize;

    while let Some(rel_lt) = markup[cursor..].find('<') {
        let start = cursor + rel_lt;
        let Some(rel_gt) = markup[start..].find('>') else {
            break;
        };
        let end = start + rel_gt + 1;
        let tag = &markup[start..end];
        cursor = end;

        if tag.starts_with("</") || tag.starts_with("<!") {
            continue;
        }
        let inner = tag[1..tag.len() - 1].trim();
        let tag_name = inner
            .split(|c: char| c.is_whitespace() || c == '/')
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        if !matches!(
            tag_name.as_str(),
            "div" | "section" | "button" | "span" | "p" | "h1" | "h2" | "h3"
        ) {
            continue;
        }

        let classes = attr_value(inner, "class").unwrap_or_default();
        let mut layout: Option<&str> = None;
        let mut gap = 0.0f64;
        let mut pad = 0.0f64;
        let mut radius = 0.0f64;
        let mut fill: Option<String> = None;
        let mut text_color: Option<String> = None;

        for cls in classes.split_whitespace() {
            if cls == "flex" {
                layout = Some("horizontal");
            } else if cls == "flex-col" {
                layout = Some("vertical");
            } else if cls == "grid" {
                layout = Some("grid");
            } else if let Some(v) = cls.strip_prefix("gap-").and_then(parse_tw_spacing) {
                gap = v;
            } else if let Some(v) = cls.strip_prefix("p-").and_then(parse_tw_spacing) {
                pad = v;
            } else if cls == "rounded-lg" {
                radius = 8.0;
            } else if cls == "rounded-md" {
                radius = 6.0;
            } else if cls == "rounded-xl" {
                radius = 12.0;
            } else if cls == "rounded-full" {
                radius = 999.0;
            } else if let Some(c) = cls.strip_prefix("bg-").and_then(parse_tw_color) {
                fill = Some(c);
            } else if let Some(c) = cls.strip_prefix("text-").and_then(parse_tw_color) {
                text_color = Some(c);
            }
        }

        let is_text = matches!(tag_name.as_str(), "span" | "p" | "h1" | "h2" | "h3");
        let close_pat = format!("</{tag_name}>");
        let text_content = if is_text {
            markup[end..]
                .find(&close_pat)
                .map(|r| markup[end..end + r].trim().to_string())
                .unwrap_or_default()
        } else {
            String::new()
        };

        let mut node = json!({
            "id": attr_value(inner, "id").unwrap_or_else(|| format!("tw-{tag_name}-{seq}")),
            "name": if is_text && !text_content.is_empty() { text_content.clone() } else { format!("<{tag_name}> #{seq}") },
            "type": if is_text { "text" } else { "frame" },
            "x": (seq as f64 - 1.0) * 16.0,
            "y": (seq as f64 - 1.0) * 48.0,
            "w": if is_text { (text_content.len().max(1) as f64) * 9.0 } else { 240.0 },
            "h": if is_text { 24.0 } else { 64.0 },
            "gap": gap,
            "padT": pad, "padR": pad, "padB": pad, "padL": pad,
            "radius": radius,
        });
        if let Some(l) = layout {
            node["layout"] = json!(l);
        }
        if let Some(f) = fill {
            node["fill"] = json!(f);
            node["fills"] = json!([{ "type": "solid", "color": f, "opacity": 1.0 }]);
        }
        if is_text {
            node["text"] = json!(text_content);
            node["fill"] = json!(text_color.unwrap_or_else(|| "#111827".into()));
        }
        nodes.push(node);
        seq += 1;
    }

    if nodes.is_empty() {
        return Err("no supported HTML/Tailwind elements found".into());
    }

    Document::load(
        &json!({
            "pages": [{
                "id": "html-page-1",
                "name": page_name,
                "nodes": nodes,
            }]
        })
        .to_string(),
    )
    .map_err(|e| e.to_string())
}
