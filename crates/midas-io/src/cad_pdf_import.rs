//! Structured vector importers for `.pdf`, `.ai`, `.eps`, and `.dxf` (Tahap 3).
//! Extracts normalized vector primitives (MoveTo, LineTo, CurveTo, Rect, Circle)
//! suitable for mounting directly into a Midas `.midas` document page.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum VectorPrimitive {
    MoveTo { x: f64, y: f64 },
    LineTo { x: f64, y: f64 },
    CurveTo { cx1: f64, cy1: f64, cx2: f64, cy2: f64, x: f64, y: f64 },
    Rect { x: f64, y: f64, w: f64, h: f64 },
    Circle { cx: f64, cy: f64, r: f64 },
    Close,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ImportedVectorDoc {
    pub format: String,
    pub width: f64,
    pub height: f64,
    pub primitives: Vec<VectorPrimitive>,
}

/// Parses PDF / Illustrator (PDF-compatible `.ai`) path operators (`m`, `l`, `c`, `re`, `h`) and `/MediaBox`.
pub fn import_pdf_or_ai(input: &str) -> Result<ImportedVectorDoc, String> {
    let mut width = 612.0;
    let mut height = 792.0;
    let mut primitives = Vec::new();
    let format = if input.contains("%%Creator: Adobe Illustrator") || input.contains("/AIPrivateData") {
        "ai"
    } else if input.starts_with("%PDF-") {
        "pdf"
    } else {
        return Err("Expected %PDF- header for PDF/AI import".into());
    };

    for line in input.lines() {
        let t = line.trim();
        if let Some(pos) = t.find("/MediaBox") {
            let rest = &t[pos..];
            if let (Some(a), Some(b)) = (rest.find('['), rest.find(']')) {
                let nums: Vec<f64> = rest[a + 1..b].split_whitespace().filter_map(|s| s.parse().ok()).collect();
                if nums.len() == 4 {
                    width = (nums[2] - nums[0]).abs();
                    height = (nums[3] - nums[1]).abs();
                }
            }
        }
        let toks: Vec<&str> = t.split_whitespace().collect();
        match toks.as_slice() {
            [x, y, "m"] => {
                if let (Ok(x), Ok(y)) = (x.parse(), y.parse()) {
                    primitives.push(VectorPrimitive::MoveTo { x, y });
                }
            }
            [x, y, "l"] => {
                if let (Ok(x), Ok(y)) = (x.parse(), y.parse()) {
                    primitives.push(VectorPrimitive::LineTo { x, y });
                }
            }
            [x, y, w, h, "re"] => {
                if let (Ok(x), Ok(y), Ok(w), Ok(h)) = (x.parse(), y.parse(), w.parse(), h.parse()) {
                    primitives.push(VectorPrimitive::Rect { x, y, w, h });
                }
            }
            [x1, y1, x2, y2, x, y, "c"] => {
                if let (Ok(cx1), Ok(cy1), Ok(cx2), Ok(cy2), Ok(x), Ok(y)) =
                    (x1.parse(), y1.parse(), x2.parse(), y2.parse(), x.parse(), y.parse())
                {
                    primitives.push(VectorPrimitive::CurveTo { cx1, cy1, cx2, cy2, x, y });
                }
            }
            ["h"] => primitives.push(VectorPrimitive::Close),
            _ => {}
        }
    }

    Ok(ImportedVectorDoc { format: format.into(), width, height, primitives })
}

/// Parses Encapsulated PostScript (`.eps`) bounding box and path operators (`moveto`, `lineto`, `curveto`, `closepath`).
pub fn import_eps(input: &str) -> Result<ImportedVectorDoc, String> {
    if !input.starts_with("%!PS-Adobe") {
        return Err("Expected %!PS-Adobe header for EPS import".into());
    }
    let mut width = 612.0;
    let mut height = 792.0;
    let mut primitives = Vec::new();
    for line in input.lines() {
        let t = line.trim();
        if let Some(rest) = t.strip_prefix("%%BoundingBox:") {
            let nums: Vec<f64> = rest.split_whitespace().filter_map(|s| s.parse().ok()).collect();
            if nums.len() == 4 {
                width = (nums[2] - nums[0]).abs();
                height = (nums[3] - nums[1]).abs();
            }
            continue;
        }
        let toks: Vec<&str> = t.split_whitespace().collect();
        match toks.as_slice() {
            [x, y, "moveto"] => {
                if let (Ok(x), Ok(y)) = (x.parse(), y.parse()) {
                    primitives.push(VectorPrimitive::MoveTo { x, y });
                }
            }
            [x, y, "lineto"] => {
                if let (Ok(x), Ok(y)) = (x.parse(), y.parse()) {
                    primitives.push(VectorPrimitive::LineTo { x, y });
                }
            }
            [x1, y1, x2, y2, x, y, "curveto"] => {
                if let (Ok(cx1), Ok(cy1), Ok(cx2), Ok(cy2), Ok(x), Ok(y)) =
                    (x1.parse(), y1.parse(), x2.parse(), y2.parse(), x.parse(), y.parse())
                {
                    primitives.push(VectorPrimitive::CurveTo { cx1, cy1, cx2, cy2, x, y });
                }
            }
            ["closepath"] => primitives.push(VectorPrimitive::Close),
            _ => {}
        }
    }
    Ok(ImportedVectorDoc { format: "eps".into(), width, height, primitives })
}

/// Parses ASCII AutoCAD `.dxf` `LINE` and `CIRCLE` entities using group codes `10/20/11/21/40`.
pub fn import_dxf(input: &str) -> Result<ImportedVectorDoc, String> {
    let lines: Vec<&str> = input.lines().map(|l| l.trim()).collect();
    let mut primitives = Vec::new();
    let mut i = 0;
    while i + 1 < lines.len() {
        if lines[i] == "0" && lines[i + 1] == "LINE" {
            let (mut x1, mut y1, mut x2, mut y2) = (0.0, 0.0, 0.0, 0.0);
            i += 2;
            while i + 1 < lines.len() && lines[i] != "0" {
                match lines[i] {
                    "10" => x1 = lines[i + 1].parse().unwrap_or(0.0),
                    "20" => y1 = lines[i + 1].parse().unwrap_or(0.0),
                    "11" => x2 = lines[i + 1].parse().unwrap_or(0.0),
                    "21" => y2 = lines[i + 1].parse().unwrap_or(0.0),
                    _ => {}
                }
                i += 2;
            }
            primitives.push(VectorPrimitive::MoveTo { x: x1, y: y1 });
            primitives.push(VectorPrimitive::LineTo { x: x2, y: y2 });
            continue;
        }
        if lines[i] == "0" && lines[i + 1] == "CIRCLE" {
            let (mut cx, mut cy, mut r) = (0.0, 0.0, 0.0);
            i += 2;
            while i + 1 < lines.len() && lines[i] != "0" {
                match lines[i] {
                    "10" => cx = lines[i + 1].parse().unwrap_or(0.0),
                    "20" => cy = lines[i + 1].parse().unwrap_or(0.0),
                    "40" => r = lines[i + 1].parse().unwrap_or(0.0),
                    _ => {}
                }
                i += 2;
            }
            primitives.push(VectorPrimitive::Circle { cx, cy, r });
            continue;
        }
        i += 1;
    }
    if primitives.is_empty() && !input.contains("SECTION") && !input.contains("ENTITIES") {
        return Err("No valid DXF sections or entities found".into());
    }
    Ok(ImportedVectorDoc { format: "dxf".into(), width: 1000.0, height: 1000.0, primitives })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn imports_pdf_ai_eps_and_dxf() {
        let pdf = "%PDF-1.4\n/MediaBox [0 0 800 600]\n10 20 m\n100 20 l\n10 20 50 50 re\nh\n";
        let d = import_pdf_or_ai(pdf).unwrap();
        assert_eq!(d.format, "pdf");
        assert_eq!((d.width, d.height), (800.0, 600.0));
        assert_eq!(d.primitives.len(), 4);

        let ai = "%PDF-1.5\n%%Creator: Adobe Illustrator\n0 0 m\n50 50 l\n";
        assert_eq!(import_pdf_or_ai(ai).unwrap().format, "ai");

        let eps = "%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 320 240\n0 0 moveto\n100 50 lineto\nclosepath\n";
        let e = import_eps(eps).unwrap();
        assert_eq!((e.width, e.height), (320.0, 240.0));
        assert_eq!(e.primitives.len(), 3);

        let dxf = "0\nSECTION\n2\nENTITIES\n0\nLINE\n10\n0\n20\n0\n11\n100\n21\n50\n0\nCIRCLE\n10\n25\n20\n25\n40\n10\n0\nENDSEC\n";
        let x = import_dxf(dxf).unwrap();
        assert_eq!(x.primitives.len(), 3);
    }
}
