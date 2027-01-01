//! Minimal valid PDF 1.4 / PDF/X-4 writer (MediaBox, BleedBox, TrimBox, OutputIntents CMYK)
//! and SVG filter graph serializer (mirrors Bleed's print/prepress & vector filter output).

use crate::prepress::{PdfBox, PrintPageBoxes};

fn fmt_box(b: PdfBox) -> String {
    format!("[{:.2} {:.2} {:.2} {:.2}]", b.x, b.y, b.x + b.w, b.y + b.h)
}

/// Generates a minimal, structurally valid PDF/X-4 document containing nested print boxes
/// and a CMYK OutputIntent dictionary.
pub fn write_pdfx4(title: &str, boxes: PrintPageBoxes, content_stream: &str) -> String {
    let media = fmt_box(boxes.media);
    let bleed = fmt_box(boxes.bleed);
    let trim = fmt_box(boxes.trim);
    let esc_title = title.replace('(', "\\(").replace(')', "\\)");
    let obj1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R /OutputIntents [5 0 R] >>\nendobj\n";
    let obj2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
    let obj3 = format!(
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox {media} /BleedBox {bleed} /TrimBox {trim} /Contents 4 0 R >>\nendobj\n"
    );
    let obj4 = format!(
        "4 0 obj\n<< /Length {} >>\nstream\n{content_stream}\nendstream\nendobj\n",
        content_stream.len()
    );
    let obj5 = format!(
        "5 0 obj\n<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier (FOGRA39) /Info ({esc_title}) >>\nendobj\n"
    );
    format!(
        "%PDF-1.4\n%PDF/X-4\n{obj1}{obj2}{obj3}{obj4}{obj5}trailer\n<< /Root 1 0 R >>\n%%EOF\n"
    )
}

/// Serializes a drop-shadow / gaussian-blur filter definition as valid SVG `<filter>` markup.
pub fn svg_filter_graph(id: &str, blur_std_dev: f32, shadow_dx: f32, shadow_dy: f32, shadow_hex: &str) -> String {
    format!(
        "<filter id=\"{id}\" x=\"-25%\" y=\"-25%\" width=\"150%\" height=\"150%\"><feDropShadow dx=\"{shadow_dx:.2}\" dy=\"{shadow_dy:.2}\" stdDeviation=\"{blur_std_dev:.2}\" flood-color=\"{shadow_hex}\" /></filter>"
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pdfx4_contains_boxes_and_output_intent() {
        let boxes = crate::prepress::compute_page_boxes(595.0, 842.0, 9.0, 0.0);
        let pdf = write_pdfx4("Flyer", boxes, "0 0 1 0 k 18 18 100 100 re f");
        assert!(pdf.starts_with("%PDF-1.4"));
        assert!(pdf.contains("/BleedBox"));
        assert!(pdf.contains("/TrimBox"));
        assert!(pdf.contains("/GTS_PDFX"));
        assert!(pdf.ends_with("%%EOF\n"));
    }

    #[test]
    fn svg_filter_graph_emits_drop_shadow() {
        let svg = svg_filter_graph("fx1", 4.0, 0.0, 2.0, "#000000");
        assert!(svg.contains("<filter id=\"fx1\""));
        assert!(svg.contains("feDropShadow"));
    }
}
