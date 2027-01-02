//! ICC v2/v4 profile header parser, UltraHDR gain-map metadata, and 32-plate Separations planner (Tahap 3).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct IccProfileHeader {
    pub profile_size: u32,
    pub version_major: u8,
    pub version_minor: u8,
    pub color_space: String,
    pub pcs: String,
}

/// Parses the 128-byte ICC v2/v4 binary header.
pub fn parse_icc_header(bytes: &[u8]) -> Result<IccProfileHeader, String> {
    if bytes.len() < 128 {
        return Err("ICC profile shorter than 128-byte header".into());
    }
    if &bytes[36..40] != b"acsp" {
        return Err("Invalid ICC signature (expected 'acsp')".into());
    }
    let profile_size = u32::from_be_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]);
    let version_major = bytes[8];
    let version_minor = (bytes[9] >> 4) & 0x0F;
    let color_space = String::from_utf8_lossy(&bytes[16..20]).trim().to_string();
    let pcs = String::from_utf8_lossy(&bytes[20..24]).trim().to_string();
    Ok(IccProfileHeader { profile_size, version_major, version_minor, color_space, pcs })
}

/// UltraHDR (ISO 21496-1 style) gain-map metadata for SDR + HDR dual-rendition export.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct UltraHdrGainMap {
    pub min_content_boost: f32,
    pub max_content_boost: f32,
    pub gamma: f32,
    pub offset_sdr: f32,
    pub offset_hdr: f32,
}

impl Default for UltraHdrGainMap {
    fn default() -> Self {
        Self {
            min_content_boost: 1.0,
            max_content_boost: 4.0,
            gamma: 1.0,
            offset_sdr: 1.0 / 64.0,
            offset_hdr: 1.0 / 64.0,
        }
    }
}

impl UltraHdrGainMap {
    /// Applies the gain map to a linear SDR luminance value for display headroom `headroom >= 1.0`.
    pub fn apply(&self, sdr_linear: f32, gain_norm: f32, headroom: f32) -> f32 {
        let log_min = self.min_content_boost.max(0.01).log2();
        let log_max = self.max_content_boost.max(self.min_content_boost).log2();
        let w = ((headroom.max(1.0).log2() - log_min) / (log_max - log_min).max(1e-5)).clamp(0.0, 1.0);
        let g = gain_norm.clamp(0.0, 1.0).powf(1.0 / self.gamma.max(0.01));
        let boost = (log_min + (log_max - log_min) * g).exp2();
        (sdr_linear + self.offset_sdr) * (1.0 + (boost - 1.0) * w) - self.offset_hdr
    }
}

pub const MAX_SEPARATION_PLATES: usize = 32;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SeparationPlate {
    pub index: usize,
    pub name: String,
    pub is_spot: bool,
    pub screen_angle_deg: f32,
    pub lpi: f32,
}

/// Builds a prepress plate plan starting with C/M/Y/K plus up to 28 spot inks (32 plates max).
pub fn build_separation_plates(spot_names: &[&str], lpi: f32) -> Result<Vec<SeparationPlate>, String> {
    if spot_names.len() > MAX_SEPARATION_PLATES - 4 {
        return Err(format!("Exceeded max {MAX_SEPARATION_PLATES} separation plates"));
    }
    let mut plates = vec![
        SeparationPlate { index: 0, name: "Cyan".into(), is_spot: false, screen_angle_deg: 15.0, lpi },
        SeparationPlate { index: 1, name: "Magenta".into(), is_spot: false, screen_angle_deg: 75.0, lpi },
        SeparationPlate { index: 2, name: "Yellow".into(), is_spot: false, screen_angle_deg: 0.0, lpi },
        SeparationPlate { index: 3, name: "Black".into(), is_spot: false, screen_angle_deg: 45.0, lpi },
    ];
    for (i, s) in spot_names.iter().enumerate() {
        let angle = ((i as f32) * 30.0 + 22.5) % 180.0;
        plates.push(SeparationPlate { index: 4 + i, name: (*s).to_string(), is_spot: true, screen_angle_deg: angle, lpi });
    }
    Ok(plates)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_icc_v4_header() {
        let mut h = [0u8; 128];
        h[0..4].copy_from_slice(&512u32.to_be_bytes());
        h[8] = 4;
        h[9] = 0x30;
        h[16..20].copy_from_slice(b"CMYK");
        h[20..24].copy_from_slice(b"Lab ");
        h[36..40].copy_from_slice(b"acsp");
        let parsed = parse_icc_header(&h).unwrap();
        assert_eq!(parsed.version_major, 4);
        assert_eq!(parsed.version_minor, 3);
        assert_eq!(parsed.color_space, "CMYK");
        assert_eq!(parsed.pcs, "Lab");
    }

    #[test]
    fn ultrahdr_gain_map_boosts_hdr_output() {
        let gm = UltraHdrGainMap::default();
        let sdr = gm.apply(0.5, 1.0, 1.0);
        let hdr = gm.apply(0.5, 1.0, 4.0);
        assert!(hdr > sdr * 2.0);
    }

    #[test]
    fn builds_up_to_32_separation_plates() {
        let spots: Vec<&str> = (0..28).map(|_| "Pantone Spot").collect();
        let plates = build_separation_plates(&spots, 150.0).unwrap();
        assert_eq!(plates.len(), 32);
        assert!(build_separation_plates(&vec!["TooMany"; 29], 150.0).is_err());
    }
}
