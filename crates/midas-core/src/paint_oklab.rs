//! Perceptual Oklab color interpolation & Smart Tidy-Up helper (Fase 2).
//! Mirrors Bleed's `Oklab` gradient interpolation and `arrange.blood` `tidy_up`.

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Oklab {
    pub l: f32,
    pub a: f32,
    pub b: f32,
}

fn srgb_to_linear(c: u8) -> f32 {
    let s = f32::from(c) / 255.0;
    if s <= 0.04045 { s / 12.92 } else { ((s + 0.055) / 1.055).powf(2.4) }
}

fn linear_to_srgb(v: f32) -> u8 {
    let c = v.clamp(0.0, 1.0);
    let s = if c <= 0.0031308 { c * 12.92 } else { 1.055 * c.powf(1.0 / 2.4) - 0.055 };
    (s * 255.0).round().clamp(0.0, 255.0) as u8
}

pub fn srgb_to_oklab(rgb: [u8; 3]) -> Oklab {
    let r = srgb_to_linear(rgb[0]);
    let g = srgb_to_linear(rgb[1]);
    let b = srgb_to_linear(rgb[2]);
    let l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b).cbrt();
    let m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b).cbrt();
    let s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b).cbrt();
    Oklab {
        l: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    }
}

pub fn oklab_to_srgb(c: Oklab) -> [u8; 3] {
    let l_ = c.l + 0.3963377774 * c.a + 0.2158037573 * c.b;
    let m_ = c.l - 0.1055613458 * c.a - 0.0638541728 * c.b;
    let s_ = c.l - 0.0894841775 * c.a - 1.2914855480 * c.b;
    let l = l_ * l_ * l_;
    let m = m_ * m_ * m_;
    let s = s_ * s_ * s_;
    [
        linear_to_srgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        linear_to_srgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        linear_to_srgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
    ]
}

/// Interpolates two sRGB colors perceptually through Oklab (avoids muddy midpoints).
pub fn lerp_oklab(c0: [u8; 3], c1: [u8; 3], t: f32) -> [u8; 3] {
    let k = t.clamp(0.0, 1.0);
    let a = srgb_to_oklab(c0);
    let b = srgb_to_oklab(c1);
    oklab_to_srgb(Oklab {
        l: a.l + (b.l - a.l) * k,
        a: a.a + (b.a - a.a) * k,
        b: a.b + (b.b - a.b) * k,
    })
}

/// Equalizes horizontal spacing across `(pos, size)` items sorted left-to-right.
pub fn tidy_up_axis(items: &mut [(f64, f64)], gap: f64) {
    if items.len() < 2 {
        return;
    }
    items.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let mut cursor = items[0].0;
    for item in items.iter_mut() {
        item.0 = cursor;
        cursor += item.1 + gap;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn oklab_round_trip_and_tidy_up_spacing() {
        let orig = [22, 119, 255];
        let back = oklab_to_srgb(srgb_to_oklab(orig));
        for i in 0..3 {
            assert!((i32::from(orig[i]) - i32::from(back[i])).abs() <= 1);
        }
        let mid = lerp_oklab([255, 0, 0], [0, 0, 255], 0.5);
        assert!(mid[0] > 50 && mid[2] > 50);

        let mut row = vec![(100.0, 20.0), (10.0, 30.0), (45.0, 10.0)];
        tidy_up_axis(&mut row, 8.0);
        assert_eq!(row[0].0, 10.0);
        assert_eq!(row[1].0, 48.0);
        assert_eq!(row[2].0, 66.0);
    }
}
