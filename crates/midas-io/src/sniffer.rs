//! Magic-byte file sniffer, Drop Router & Import Report (Fase 5).
//! Midas keeps `.midas` as its native document format (explicitly does NOT use `.bleed`).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DetectedFormat {
    Midas,
    Fig,
    Psd,
    Psb,
    Pdf,
    Svg,
    Png,
    Jpeg,
    Webp,
    Tiff,
    OpenExr,
    Html,
    DtcgTokens,
    Unknown,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DropAction {
    OpenDocument,
    PlaceCard,
    PlaceImagesOnCanvas,
    OpenBatchImportDialog,
    Reject,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ImportReport {
    pub kept: Vec<String>,
    pub changed: Vec<String>,
    pub left_out: Vec<String>,
    pub failed: Vec<String>,
}

/// Sniffs file format from magic bytes first, falling back to extension.
pub fn sniff_format(name: &str, bytes: &[u8]) -> DetectedFormat {
    if bytes.starts_with(b"\x89PNG\r\n\x1a\n") { return DetectedFormat::Png; }
    if bytes.starts_with(b"\xff\xd8\xff") { return DetectedFormat::Jpeg; }
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" { return DetectedFormat::Webp; }
    if bytes.starts_with(b"%PDF-") { return DetectedFormat::Pdf; }
    if bytes.starts_with(b"8BPS") {
        return if bytes.get(5) == Some(&2) { DetectedFormat::Psb } else { DetectedFormat::Psd };
    }
    if bytes.starts_with(b"II*\0") || bytes.starts_with(b"MM\0*") { return DetectedFormat::Tiff; }
    if bytes.starts_with(&[0x76, 0x2f, 0x31, 0x01]) { return DetectedFormat::OpenExr; }
    if bytes.starts_with(b"fig-kiwi") { return DetectedFormat::Fig; }

    let ext = name.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    match ext.as_str() {
        "midas" => DetectedFormat::Midas,
        "fig" => DetectedFormat::Fig,
        "psd" => DetectedFormat::Psd,
        "psb" => DetectedFormat::Psb,
        "pdf" => DetectedFormat::Pdf,
        "svg" | "svgz" => DetectedFormat::Svg,
        "png" => DetectedFormat::Png,
        "jpg" | "jpeg" => DetectedFormat::Jpeg,
        "webp" => DetectedFormat::Webp,
        "tif" | "tiff" => DetectedFormat::Tiff,
        "exr" => DetectedFormat::OpenExr,
        "html" | "htm" => DetectedFormat::Html,
        "json" => {
            if bytes.windows(6).any(|w| w == b"$value") { DetectedFormat::DtcgTokens }
            else { DetectedFormat::Midas }
        }
        _ => DetectedFormat::Unknown,
    }
}

/// Decides how dropped files should enter Studio (matching Bleed's `drop_router.blood`).
pub fn route_drop(formats: &[DetectedFormat]) -> DropAction {
    if formats.is_empty() { return DropAction::Reject; }
    if formats.len() >= 20 { return DropAction::OpenBatchImportDialog; }
    if formats.len() == 1 {
        return match formats[0] {
            DetectedFormat::Midas | DetectedFormat::Fig => DropAction::OpenDocument,
            DetectedFormat::Psd | DetectedFormat::Psb | DetectedFormat::Pdf | DetectedFormat::Svg | DetectedFormat::Html => DropAction::PlaceCard,
            DetectedFormat::Png | DetectedFormat::Jpeg | DetectedFormat::Webp | DetectedFormat::Tiff | DetectedFormat::OpenExr => DropAction::PlaceImagesOnCanvas,
            DetectedFormat::DtcgTokens => DropAction::PlaceCard,
            DetectedFormat::Unknown => DropAction::Reject,
        };
    }
    if formats.iter().all(|f| matches!(f, DetectedFormat::Png | DetectedFormat::Jpeg | DetectedFormat::Webp)) {
        DropAction::PlaceImagesOnCanvas
    } else {
        DropAction::OpenBatchImportDialog
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sniffs_magic_bytes_and_routes_midas_only() {
        assert_eq!(sniff_format("a.bin", b"\x89PNG\r\n\x1a\nxxxx"), DetectedFormat::Png);
        assert_eq!(sniff_format("a.psd", b"8BPS\x00\x01"), DetectedFormat::Psd);
        assert_eq!(sniff_format("a.psb", b"8BPS\x00\x02"), DetectedFormat::Psb);
        assert_eq!(sniff_format("doc.midas", b"{}"), DetectedFormat::Midas);
        assert_eq!(sniff_format("doc.bleed", b"{}"), DetectedFormat::Unknown);
        assert_eq!(route_drop(&[DetectedFormat::Midas]), DropAction::OpenDocument);
        assert_eq!(route_drop(&[DetectedFormat::Psd]), DropAction::PlaceCard);
        assert_eq!(route_drop(&[DetectedFormat::Unknown]), DropAction::Reject);
    }
}
