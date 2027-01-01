//! Minimal ASCII DXF (R2010) and EPSF-3.0 Level 3 vector exporters/importers (Fase 5).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct VecSeg {
    pub x1: f64,
    pub y1: f64,
    pub x2: f64,
    pub y2: f64,
}

/// Exports line segments as a deterministic ASCII DXF (R2010) file.
pub fn export_dxf_lines(segments: &[VecSeg], layer: &str) -> String {
    let mut out = String::from("0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1024\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n");
    for s in segments {
        out.push_str(&format!(
            "0\nLINE\n8\n{layer}\n10\n{:.4}\n20\n{:.4}\n11\n{:.4}\n21\n{:.4}\n",
            s.x1, s.y1, s.x2, s.y2
        ));
    }
    out.push_str("0\nENDSEC\n0\nEOF\n");
    out
}

/// Parses `LINE` entities from an ASCII DXF string.
pub fn import_dxf_lines(dxf: &str) -> Vec<VecSeg> {
    let lines: Vec<&str> = dxf.lines().map(str::trim).collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i + 1 < lines.len() {
        if lines[i] == "0" && lines[i + 1] == "LINE" {
            let (mut x1, mut y1, mut x2, mut y2) = (0.0, 0.0, 0.0, 0.0);
            i += 2;
            while i + 1 < lines.len() && lines[i] != "0" {
                let code = lines[i];
                let val = lines[i + 1];
                match code {
                    "10" => x1 = val.parse().unwrap_or(0.0),
                    "20" => y1 = val.parse().unwrap_or(0.0),
                    "11" => x2 = val.parse().unwrap_or(0.0),
                    "21" => y2 = val.parse().unwrap_or(0.0),
                    _ => {}
                }
                i += 2;
            }
            out.push(VecSeg { x1, y1, x2, y2 });
            continue;
        }
        i += 1;
    }
    out
}

/// Exports line segments as a safe PostScript Level 3 EPSF-3.0 document (no forbidden operators).
pub fn export_eps_lines(segments: &[VecSeg], width: f64, height: f64) -> String {
    let w = width.max(1.0).ceil() as i64;
    let h = height.max(1.0).ceil() as i64;
    let mut out = format!(
        "%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 {w} {h}\n%%LanguageLevel: 3\n%%EndComments\nnewpath\n"
    );
    for s in segments {
        out.push_str(&format!("{:.3} {:.3} moveto {:.3} {:.3} lineto\n", s.x1, height - s.y1, s.x2, height - s.y2));
    }
    out.push_str("stroke\nshowpage\n%%EOF\n");
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_dxf_and_emits_valid_eps() {
        let segs = vec![
            VecSeg { x1: 0.0, y1: 0.0, x2: 100.0, y2: 50.0 },
            VecSeg { x1: 100.0, y1: 50.0, x2: 200.0, y2: 0.0 },
        ];
        let dxf = export_dxf_lines(&segs, "MIDAS");
        assert!(dxf.contains("AC1024"));
        let parsed = import_dxf_lines(&dxf);
        assert_eq!(parsed, segs);

        let eps = export_eps_lines(&segs, 200.0, 100.0);
        assert!(eps.starts_with("%!PS-Adobe-3.0 EPSF-3.0"));
        assert!(eps.contains("%%BoundingBox: 0 0 200 100"));
        assert!(eps.contains("moveto"));
    }
}
