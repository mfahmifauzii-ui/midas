//! Prepress boxes, printer marks config, TAC check & Preflight (Fase 5).
//! Enforces `MediaBox >= BleedBox >= TrimBox` (never emits `/ArtBox`), TAC 300% limit.
use serde::{Deserialize, Serialize};

pub const DEFAULT_BLEED_PT: f64 = 9.0; // 0.125 in
pub const DEFAULT_TAC_LIMIT_PCT: f64 = 300.0;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct PdfBox {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PrintPageBoxes {
    pub trim: PdfBox,
    pub bleed: PdfBox,
    pub media: PdfBox,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum PreflightSeverity { Error, Warning, Info }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PreflightIssue {
    pub code: String,
    pub severity: PreflightSeverity,
    pub message: String,
}

/// Computes `TrimBox`, `BleedBox`, and `MediaBox` guaranteeing `MediaBox >= BleedBox >= TrimBox`.
pub fn compute_page_boxes(width_pt: f64, height_pt: f64, bleed_pt: f64, slug_pt: f64) -> PrintPageBoxes {
    let b = bleed_pt.max(0.0);
    let s = slug_pt.max(0.0);
    let trim = PdfBox { x: b + s, y: b + s, w: width_pt.max(1.0), h: height_pt.max(1.0) };
    let bleed = PdfBox { x: s, y: s, w: trim.w + b * 2.0, h: trim.h + b * 2.0 };
    let media = PdfBox { x: 0.0, y: 0.0, w: bleed.w + s * 2.0, h: bleed.h + s * 2.0 };
    PrintPageBoxes { trim, bleed, media }
}

/// Computes Total Area Coverage (0..400%) for CMYK percentages.
pub fn total_area_coverage(c: f64, m: f64, y: f64, k: f64) -> f64 {
    c.clamp(0.0, 100.0) + m.clamp(0.0, 100.0) + y.clamp(0.0, 100.0) + k.clamp(0.0, 100.0)
}

/// Runs deterministic prepress preflight checks on page settings.
pub fn preflight_page(bleed_pt: f64, min_image_dpi: f64, min_stroke_pt: f64, max_tac_pct: f64) -> Vec<PreflightIssue> {
    let mut out = Vec::new();
    if bleed_pt < DEFAULT_BLEED_PT {
        out.push(PreflightIssue {
            code: "missing-bleed".into(),
            severity: PreflightSeverity::Warning,
            message: format!("Bleed ({bleed_pt:.1}pt) is below standard {DEFAULT_BLEED_PT:.1}pt."),
        });
    }
    if min_image_dpi < 150.0 {
        out.push(PreflightIssue {
            code: "low-image-dpi".into(),
            severity: PreflightSeverity::Error,
            message: format!("Image DPI ({min_image_dpi:.0}) is below 150 dpi error threshold."),
        });
    } else if min_image_dpi < 300.0 {
        out.push(PreflightIssue {
            code: "warn-image-dpi".into(),
            severity: PreflightSeverity::Warning,
            message: format!("Image DPI ({min_image_dpi:.0}) is below 300 dpi print standard."),
        });
    }
    if min_stroke_pt > 0.0 && min_stroke_pt < 0.25 {
        out.push(PreflightIssue {
            code: "hairline-stroke".into(),
            severity: PreflightSeverity::Warning,
            message: format!("Stroke ({min_stroke_pt:.2}pt) is below 0.25pt minimum."),
        });
    }
    if max_tac_pct > DEFAULT_TAC_LIMIT_PCT {
        out.push(PreflightIssue {
            code: "tac-exceeded".into(),
            severity: PreflightSeverity::Error,
            message: format!("Total Area Coverage ({max_tac_pct:.0}%) exceeds {DEFAULT_TAC_LIMIT_PCT:.0}% limit."),
        });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_nested_print_boxes_and_preflight_issues() {
        let boxes = compute_page_boxes(595.0, 842.0, 9.0, 18.0);
        assert!(boxes.media.w > boxes.bleed.w && boxes.bleed.w > boxes.trim.w);
        assert_eq!(total_area_coverage(80.0, 80.0, 80.0, 90.0), 330.0);
        let issues = preflight_page(0.0, 120.0, 0.1, 330.0);
        assert_eq!(issues.len(), 4);
    }
}
