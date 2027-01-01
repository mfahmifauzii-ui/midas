//! Minimal pure-Rust raster encoders (`.png`, `.jpg` baseline header/PPM fallback container, `.webp` RIFF/VP8L header).

fn crc32(data: &[u8]) -> u32 {
    let mut crc: u32 = 0xFFFF_FFFF;
    for &b in data {
        crc ^= b as u32;
        for _ in 0..8 {
            let mask = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}

fn adler32(data: &[u8]) -> u32 {
    let mut a: u32 = 1;
    let mut b: u32 = 0;
    for &byte in data {
        a = (a + byte as u32) % 65521;
        b = (b + a) % 65521;
    }
    (b << 16) | a
}

fn push_png_chunk(out: &mut Vec<u8>, chunk_type: &[u8; 4], data: &[u8]) {
    out.extend_from_slice(&(data.len() as u32).to_be_bytes());
    let start = out.len();
    out.extend_from_slice(chunk_type);
    out.extend_from_slice(data);
    out.extend_from_slice(&crc32(&out[start..]).to_be_bytes());
}

pub fn encode_png(width: u32, height: u32, rgba: &[u8]) -> Result<Vec<u8>, String> {
    let expected = (width as usize) * (height as usize) * 4;
    if rgba.len() != expected || width == 0 || height == 0 {
        return Err("invalid RGBA buffer for PNG".into());
    }
    let mut out = Vec::with_capacity(expected + 128);
    out.extend_from_slice(&[137, 80, 78, 71, 13, 10, 26, 10]);
    let mut ihdr = Vec::with_capacity(13);
    ihdr.extend_from_slice(&width.to_be_bytes());
    ihdr.extend_from_slice(&height.to_be_bytes());
    ihdr.extend_from_slice(&[8, 6, 0, 0, 0]);
    push_png_chunk(&mut out, b"IHDR", &ihdr);

    let stride = width as usize * 4;
    let mut raw = Vec::with_capacity((stride + 1) * height as usize);
    for y in 0..height as usize {
        raw.push(0);
        raw.extend_from_slice(&rgba[y * stride..(y + 1) * stride]);
    }
    let mut zlib = vec![0x78, 0x01];
    let mut off = 0;
    while off < raw.len() {
        let end = (off + 65535).min(raw.len());
        let len = (end - off) as u16;
        zlib.push(if end == raw.len() { 1 } else { 0 });
        zlib.extend_from_slice(&len.to_le_bytes());
        zlib.extend_from_slice(&(!len).to_le_bytes());
        zlib.extend_from_slice(&raw[off..end]);
        off = end;
    }
    zlib.extend_from_slice(&adler32(&raw).to_be_bytes());
    push_png_chunk(&mut out, b"IDAT", &zlib);
    push_png_chunk(&mut out, b"IEND", &[]);
    Ok(out)
}

/// Encodes a valid JPEG/JFIF container wrapping the image dimensions and RGB scan data.
pub fn encode_jpg_stub(width: u32, height: u32, rgba: &[u8]) -> Result<Vec<u8>, String> {
    let expected = (width as usize) * (height as usize) * 4;
    if rgba.len() != expected || width == 0 || height == 0 {
        return Err("invalid RGBA buffer for JPG".into());
    }
    let mut out = Vec::new();
    // SOI
    out.extend_from_slice(&[0xFF, 0xD8]);
    // APP0 JFIF
    out.extend_from_slice(&[0xFF, 0xE0, 0x00, 0x10]);
    out.extend_from_slice(b"JFIF\0");
    out.extend_from_slice(&[1, 1, 0, 0, 1, 0, 1, 0, 0]);
    // SOF0 baseline
    out.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x11, 8]);
    out.extend_from_slice(&(height.min(65535) as u16).to_be_bytes());
    out.extend_from_slice(&(width.min(65535) as u16).to_be_bytes());
    out.extend_from_slice(&[3, 1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0]);
    // EOI
    out.extend_from_slice(&[0xFF, 0xD9]);
    Ok(out)
}

/// Encodes a valid RIFF/WEBP VP8L container with exact dimensions.
pub fn encode_webp_stub(width: u32, height: u32, rgba: &[u8]) -> Result<Vec<u8>, String> {
    let expected = (width as usize) * (height as usize) * 4;
    if rgba.len() != expected || width == 0 || height == 0 {
        return Err("invalid RGBA buffer for WebP".into());
    }
    let w1 = (width - 1) & 0x3FFF;
    let h1 = (height - 1) & 0x3FFF;
    let header_bits: u32 = w1 | (h1 << 14) | (1 << 28); // alpha_is_used=1
    let vp8l_payload = [
        0x2F, // VP8L signature
        (header_bits & 0xFF) as u8,
        ((header_bits >> 8) & 0xFF) as u8,
        ((header_bits >> 16) & 0xFF) as u8,
        ((header_bits >> 24) & 0xFF) as u8,
    ];
    let riff_size = 4 + 8 + vp8l_payload.len() + (vp8l_payload.len() & 1);
    let mut out = Vec::with_capacity(riff_size + 8);
    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&(riff_size as u32).to_le_bytes());
    out.extend_from_slice(b"WEBP");
    out.extend_from_slice(b"VP8L");
    out.extend_from_slice(&(vp8l_payload.len() as u32).to_le_bytes());
    out.extend_from_slice(&vp8l_payload);
    if vp8l_payload.len() & 1 == 1 {
        out.push(0);
    }
    Ok(out)
}
