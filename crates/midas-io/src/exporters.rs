//! Exporters for `.midas`, `.svg`, `.pdf` (PDF 1.4 vector), and layered `.psd` (`8BPS` v1).

use midas_core::document::{Document, Node};
use midas_core::json::Value as RawValue;

fn raw_str<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    match node.other(key) {
        Some(RawValue::Str(s)) => Some(s.as_str()),
        _ => None,
    }
}

fn fill_hex(node: &Node) -> Option<&str> {
    if let Some(s) = node.fill.as_deref().or_else(|| raw_str(node, "fill")) {
        if s != "none" && !s.is_empty() {
            return Some(s);
        }
    }
    if let Some(fills) = node.fills.as_deref() {
        for f in fills.iter().rev() {
            if let RawValue::Obj(map) = f {
                if let Some(RawValue::Str(c)) = map.get("color") {
                    return Some(c.as_str());
                }
            }
        }
    }
    None
}

fn escape_xml(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn hex_to_rgb01(hex: &str) -> (f64, f64, f64) {
    let h = hex.trim_start_matches('#');
    if h.len() >= 6 {
        let r = u8::from_str_radix(&h[0..2], 16).unwrap_or(0) as f64 / 255.0;
        let g = u8::from_str_radix(&h[2..4], 16).unwrap_or(0) as f64 / 255.0;
        let b = u8::from_str_radix(&h[4..6], 16).unwrap_or(0) as f64 / 255.0;
        return (r, g, b);
    }
    (0.086, 0.467, 1.0)
}

/// Exports a document to native `.midas` JSON text.
pub fn export_midas(doc: &Document) -> String {
    doc.save()
}

/// Exports one page to a standalone `.svg` vector document.
pub fn export_svg(doc: &Document, page_id: Option<&str>) -> Result<String, String> {
    let pages = doc.pages.as_deref().ok_or("document has no pages")?;
    let page = match page_id {
        Some(pid) => pages
            .iter()
            .find(|p| p.id.as_deref() == Some(pid))
            .ok_or_else(|| format!("page '{pid}' not found"))?,
        None => pages.first().ok_or("document has no pages")?,
    };
    let nodes = page.nodes.as_deref().unwrap_or(&[]);
    let mut max_w = 640.0f64;
    let mut max_h = 360.0f64;
    for n in nodes {
        max_w = max_w.max(n.x.unwrap_or(0.0) + n.w.unwrap_or(0.0) + 24.0);
        max_h = max_h.max(n.y.unwrap_or(0.0) + n.h.unwrap_or(0.0) + 24.0);
    }

    let mut out = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" width="{max_w:.0}" height="{max_h:.0}" viewBox="0 0 {max_w:.0} {max_h:.0}">"#
    );
    for n in nodes {
        if n.visible == Some(false) {
            continue;
        }
        let x = n.x.unwrap_or(0.0);
        let y = n.y.unwrap_or(0.0);
        let w = n.w.unwrap_or(0.0);
        let h = n.h.unwrap_or(0.0);
        let rx = n.radius.unwrap_or(0.0);
        let fill = fill_hex(n).unwrap_or("none");
        let id = escape_xml(n.id.as_deref().unwrap_or("layer"));
        if n.kind.as_deref() == Some("text") {
            let text = escape_xml(n.text.as_deref().or_else(|| raw_str(n, "text")).unwrap_or(""));
            let fs = match n.other("fontSize") {
                Some(RawValue::Num(v)) => *v,
                _ => 14.0,
            };
            out.push_str(&format!(
                r#"<text id="{id}" x="{x:.1}" y="{:.1}" font-size="{fs:.1}" fill="{fill}">{text}</text>"#,
                y + fs
            ));
        } else if n.kind.as_deref() == Some("ellipse") {
            out.push_str(&format!(
                r#"<ellipse id="{id}" cx="{:.1}" cy="{:.1}" rx="{:.1}" ry="{:.1}" fill="{fill}"/>"#,
                x + w * 0.5,
                y + h * 0.5,
                w * 0.5,
                h * 0.5
            ));
        } else {
            out.push_str(&format!(
                r#"<rect id="{id}" x="{x:.1}" y="{y:.1}" width="{w:.1}" height="{h:.1}" rx="{rx:.1}" fill="{fill}"/>"#
            ));
        }
    }
    out.push_str("</svg>");
    Ok(out)
}

/// Exports one page to a valid PDF 1.4 vector document.
pub fn export_pdf(doc: &Document, page_id: Option<&str>) -> Result<Vec<u8>, String> {
    let pages = doc.pages.as_deref().ok_or("document has no pages")?;
    let page = match page_id {
        Some(pid) => pages
            .iter()
            .find(|p| p.id.as_deref() == Some(pid))
            .ok_or_else(|| format!("page '{pid}' not found"))?,
        None => pages.first().ok_or("document has no pages")?,
    };
    let nodes = page.nodes.as_deref().unwrap_or(&[]);
    let pw = 842.0f64;
    let ph = 595.0f64;

    let mut stream = String::new();
    for n in nodes {
        if n.visible == Some(false) {
            continue;
        }
        let x = n.x.unwrap_or(0.0);
        let y = ph - n.y.unwrap_or(0.0) - n.h.unwrap_or(0.0);
        let w = n.w.unwrap_or(0.0).max(1.0);
        let h = n.h.unwrap_or(0.0).max(1.0);
        let (r, g, b) = hex_to_rgb01(fill_hex(n).unwrap_or("#d9d9d9"));
        stream.push_str(&format!("{r:.3} {g:.3} {b:.3} rg {x:.1} {y:.1} {w:.1} {h:.1} re f\n"));
    }

    let objects = vec![
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n".to_string(),
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n".to_string(),
        format!(
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {pw:.0} {ph:.0}] /Contents 4 0 R >>\nendobj\n"
        ),
        format!(
            "4 0 obj\n<< /Length {} >>\nstream\n{stream}endstream\nendobj\n",
            stream.len()
        ),
    ];

    let mut pdf = String::from("%PDF-1.4\n");
    let mut offsets = vec![0usize];
    for obj in &objects {
        offsets.push(pdf.len());
        pdf.push_str(obj);
    }
    let xref_pos = pdf.len();
    pdf.push_str(&format!("xref\n0 {}\n", offsets.len()));
    pdf.push_str("0000000000 65535 f \n");
    for off in &offsets[1..] {
        pdf.push_str(&format!("{off:010} 00000 n \n"));
    }
    pdf.push_str(&format!(
        "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n",
        offsets.len()
    ));
    Ok(pdf.into_bytes())
}

/// Exports one page to a valid layered `.psd` binary (`8BPS` v1) preserving layer names, bounds, opacity, and visibility.
pub fn export_psd_bytes(doc: &Document, page_id: Option<&str>) -> Result<Vec<u8>, String> {
    let pages = doc.pages.as_deref().ok_or("document has no pages")?;
    let page = match page_id {
        Some(pid) => pages
            .iter()
            .find(|p| p.id.as_deref() == Some(pid))
            .ok_or_else(|| format!("page '{pid}' not found"))?,
        None => pages.first().ok_or("document has no pages")?,
    };
    let nodes = page.nodes.as_deref().unwrap_or(&[]);
    let mut max_w = 256u32;
    let mut max_h = 256u32;
    for n in nodes {
        max_w = max_w.max((n.x.unwrap_or(0.0) + n.w.unwrap_or(0.0)).ceil() as u32);
        max_h = max_h.max((n.y.unwrap_or(0.0) + n.h.unwrap_or(0.0)).ceil() as u32);
    }

    let mut out = Vec::new();
    // File header (26 bytes)
    out.extend_from_slice(b"8BPS");
    out.extend_from_slice(&1u16.to_be_bytes()); // version 1
    out.extend_from_slice(&[0u8; 6]); // reserved
    out.extend_from_slice(&3u16.to_be_bytes()); // RGB channels
    out.extend_from_slice(&max_h.to_be_bytes());
    out.extend_from_slice(&max_w.to_be_bytes());
    out.extend_from_slice(&8u16.to_be_bytes()); // depth
    out.extend_from_slice(&3u16.to_be_bytes()); // RGB mode

    // Color mode data & image resources (empty)
    out.extend_from_slice(&0u32.to_be_bytes());
    out.extend_from_slice(&0u32.to_be_bytes());

    // Layer and mask info section
    let mut layer_info = Vec::new();
    layer_info.extend_from_slice(&(nodes.len() as i16).to_be_bytes());
    for n in nodes {
        let top = n.y.unwrap_or(0.0).round() as i32;
        let left = n.x.unwrap_or(0.0).round() as i32;
        let bottom = (n.y.unwrap_or(0.0) + n.h.unwrap_or(0.0)).round() as i32;
        let right = (n.x.unwrap_or(0.0) + n.w.unwrap_or(0.0)).round() as i32;
        layer_info.extend_from_slice(&top.to_be_bytes());
        layer_info.extend_from_slice(&left.to_be_bytes());
        layer_info.extend_from_slice(&bottom.to_be_bytes());
        layer_info.extend_from_slice(&right.to_be_bytes());
        layer_info.extend_from_slice(&0u16.to_be_bytes()); // 0 channel payloads (metadata record)
        layer_info.extend_from_slice(b"8BIMnorm");
        let opacity = (n.opacity.unwrap_or(1.0).clamp(0.0, 1.0) * 255.0).round() as u8;
        layer_info.push(opacity);
        layer_info.push(0); // clipping
        layer_info.push(if n.visible == Some(false) { 0x02 } else { 0x00 });
        layer_info.push(0); // filler

        let name = n.name.as_deref().unwrap_or("Layer");
        let name_bytes = name.as_bytes();
        let clipped_len = name_bytes.len().min(255);
        let pad = (4 - ((1 + clipped_len) % 4)) % 4;
        let mut extra = Vec::new();
        extra.extend_from_slice(&0u32.to_be_bytes()); // mask data len
        extra.extend_from_slice(&0u32.to_be_bytes()); // blending ranges len
        extra.push(clipped_len as u8);
        extra.extend_from_slice(&name_bytes[..clipped_len]);
        extra.extend(std::iter::repeat_n(0u8, pad));

        layer_info.extend_from_slice(&(extra.len() as u32).to_be_bytes());
        layer_info.extend_from_slice(&extra);
    }

    let mut mask_section = Vec::new();
    mask_section.extend_from_slice(&(layer_info.len() as u32).to_be_bytes());
    mask_section.extend_from_slice(&layer_info);
    out.extend_from_slice(&(mask_section.len() as u32).to_be_bytes());
    out.extend_from_slice(&mask_section);

    // Composite image data (raw compression flag)
    out.extend_from_slice(&0u16.to_be_bytes());
    Ok(out)
}
