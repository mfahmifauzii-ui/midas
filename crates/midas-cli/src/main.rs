//! `midas` CLI (Fase 6):
//!   midas mcp [--file design.midas] [--duration 4h] [--access edit]
//!   midas --file design.midas render -o out.png [--page <id>] [--scale <n>]

mod png;
mod render_headless;

use midas_core::document::Document;
use midas_io::unpack::{pack_files_to_midas, unpack_midas_to_files, UnpackedFile};
use midas_mcp::{build_numbered_preview, make_session_token, AccessLevel, DurationPreset, McpServer, McpSession, ResourceScope};
use midas_mcp::lint_catalog::full_rule_catalog;
use render_headless::{render_page_png, RenderOptions};
use std::io::{self, BufRead, Write};
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn load_doc(path: &PathBuf) -> Result<Document, String> {
    let text = std::fs::read_to_string(path)
        .map_err(|e| format!("failed to read '{}': {e}", path.display()))?;
    Document::load(&text).map_err(|e| e.to_string())
}

fn run_mcp(file: Option<PathBuf>, duration_str: &str, access_str: &str) -> Result<(), String> {
    let duration = DurationPreset::parse(duration_str)?;
    let access = AccessLevel::parse(access_str)?;
    let ts = now_ms();
    let session = McpSession::new(
        "cli-session",
        make_session_token(42, ts),
        "midas-cli",
        access,
        duration,
        ResourceScope::unrestricted(),
        ts,
    );
    let mut doc = match &file {
        Some(p) => Some(load_doc(p)?),
        None => None,
    };
    let mut srv = McpServer::new(session);

    let stdin = io::stdin();
    let stdout = io::stdout();
    let mut out = stdout.lock();
    for line in stdin.lock().lines() {
        let line = line.map_err(|e| format!("stdin read error: {e}"))?;
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let resp = srv.handle_rpc(doc.as_mut(), trimmed, now_ms());
        writeln!(out, "{resp}").map_err(|e| format!("stdout write error: {e}"))?;
        out.flush().map_err(|e| format!("stdout flush error: {e}"))?;
    }
    if let (Some(p), Some(d)) = (file, doc) {
        let saved = d.save();
        let _ = std::fs::write(&p, saved);
    }
    Ok(())
}

fn base64url_encode(data: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut out = String::with_capacity((data.len() + 2) / 3 * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0] as usize;
        let b1 = *chunk.get(1).unwrap_or(&0) as usize;
        let b2 = *chunk.get(2).unwrap_or(&0) as usize;
        out.push(TABLE[b0 >> 2] as char);
        out.push(TABLE[((b0 & 0x03) << 4) | (b1 >> 4)] as char);
        if chunk.len() > 1 { out.push(TABLE[((b1 & 0x0f) << 2) | (b2 >> 6)] as char); }
        if chunk.len() > 2 { out.push(TABLE[b2 & 0x3f] as char); }
    }
    out
}

fn run_stats(file: PathBuf) -> Result<(), String> {
    let doc = load_doc(&file)?;
    let pages_slice = doc.pages.as_deref().unwrap_or(&[]);
    let pages = pages_slice.len();
    let nodes: usize = pages_slice.iter().map(|p| p.nodes.as_deref().unwrap_or(&[]).len()).sum();
    let size = std::fs::metadata(&file).map(|m| m.len()).unwrap_or(0);
    let report = serde_json::json!({
        "file": file.display().to_string(),
        "bytes": size,
        "pages": pages,
        "nodes": nodes,
        "lintRules": full_rule_catalog().len(),
    });
    println!("{}", serde_json::to_string_pretty(&report).unwrap_or_default());
    Ok(())
}

fn run_healthcheck() -> Result<(), String> {
    let report = serde_json::json!({
        "status": "ok",
        "format": ".midas",
        "mcpProtocol": midas_mcp::MCP_PROTOCOL_VERSION,
        "mcpTools": midas_mcp::mcp_tool_registry().len(),
        "lintRules": full_rule_catalog().len(),
        "layerStyles": midas_render::layer_styles::ALL_LAYER_STYLES.len(),
        "shaders": midas_render::BUILTIN_SHADERS.len(),
    });
    println!("{}", serde_json::to_string_pretty(&report).unwrap_or_default());
    Ok(())
}

fn run_share(file: PathBuf) -> Result<(), String> {
    let raw = std::fs::read(&file).map_err(|e| format!("failed to read '{}': {e}", file.display()))?;
    if raw.len() > 128 * 1024 {
        return Err(format!("file exceeds 128 KiB snapshot URL limit ({} bytes)", raw.len()));
    }
    println!("#s=mds1_{}", base64url_encode(&raw));
    Ok(())
}

fn run_exec(file: PathBuf, method: &str, params_json: &str) -> Result<(), String> {
    let mut doc = load_doc(&file)?;
    let ts = now_ms();
    let session = McpSession::new("cli-exec", make_session_token(9, ts), "midas-cli", AccessLevel::Edit, DurationPreset::H4, ResourceScope::unrestricted(), ts);
    let mut srv = McpServer::new(session);
    let params: serde_json::Value = serde_json::from_str(params_json).map_err(|e| format!("invalid params JSON: {e}"))?;
    let req = serde_json::json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params });
    let resp = srv.handle_rpc(Some(&mut doc), &req.to_string(), now_ms());
    println!("{resp}");
    Ok(())
}

fn run_render(file: PathBuf, out_path: PathBuf, page_id: Option<String>, scale: f32, som: bool) -> Result<(), String> {
    let doc = load_doc(&file)?;
    let (w, h, png) = render_page_png(
        &doc,
        &RenderOptions {
            page_id: page_id.clone(),
            scale,
            max_dim: 2048,
        },
    )?;
    std::fs::write(&out_path, &png)
        .map_err(|e| format!("failed to write '{}': {e}", out_path.display()))?;
    if som {
        let pid = page_id.as_deref().unwrap_or("page-1");
        if let Ok(preview) = build_numbered_preview(&doc, pid, None, 99) {
            let som_path = out_path.with_extension("som.svg");
            let _ = std::fs::write(&som_path, &preview.svg_overlay);
            println!("wrote SoM overlay {} ({} marks)", som_path.display(), preview.items.len());
        }
    }
    println!("rendered {} ({w}x{h}, {} bytes)", out_path.display(), png.len());
    Ok(())
}

fn run_unpack(file: PathBuf, out_dir: PathBuf) -> Result<(), String> {
    let raw = std::fs::read_to_string(&file).map_err(|e| format!("failed to read '{}': {e}", file.display()))?;
    let files = unpack_midas_to_files(&raw)?;
    for f in &files {
        let dest = out_dir.join(&f.path);
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        std::fs::write(&dest, &f.content).map_err(|e| e.to_string())?;
    }
    println!("unpacked {} files to {}", files.len(), out_dir.display());
    Ok(())
}

fn run_pack(dir: PathBuf, out_file: PathBuf) -> Result<(), String> {
    let mut files = Vec::new();
    let proj_path = dir.join("project.midas.json");
    files.push(UnpackedFile {
        path: "project.midas.json".into(),
        content: std::fs::read_to_string(&proj_path).map_err(|e| format!("missing project.midas.json: {e}"))?,
    });
    let tok_path = dir.join("tokens.json");
    if tok_path.exists() {
        files.push(UnpackedFile {
            path: "tokens.json".into(),
            content: std::fs::read_to_string(&tok_path).map_err(|e| e.to_string())?,
        });
    }
    let pages_dir = dir.join("pages");
    if pages_dir.exists() {
        for entry in std::fs::read_dir(&pages_dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            if path.is_file() {
                let rel = format!("pages/{}", entry.file_name().to_string_lossy());
                files.push(UnpackedFile {
                    path: rel,
                    content: std::fs::read_to_string(&path).map_err(|e| e.to_string())?,
                });
            }
        }
    }
    let packed = pack_files_to_midas(&files)?;
    std::fs::write(&out_file, packed).map_err(|e| e.to_string())?;
    println!("packed {} files into {}", files.len(), out_file.display());
    Ok(())
}

fn run_new(out_file: PathBuf, name: &str) -> Result<(), String> {
    let raw = serde_json::json!({
        "version": 2,
        "name": name,
        "pages": [{ "id": "page-1", "name": "Page 1", "nodes": [] }]
    });
    let text = serde_json::to_string_pretty(&raw).map_err(|e| e.to_string())?;
    std::fs::write(&out_file, text).map_err(|e| format!("failed to write '{}': {e}", out_file.display()))?;
    println!("created {}", out_file.display());
    Ok(())
}

fn run_lint(file: PathBuf) -> Result<(), String> {
    let _doc = load_doc(&file)?;
    let rules = full_rule_catalog();
    println!("loaded {} ({} agent lint rules available: R001–R160)", file.display(), rules.len());
    Ok(())
}

fn usage() -> &'static str {
    "Usage:\n  midas new -o design.midas [--name <title>]\n  midas --file design.midas lint\n  midas --file design.midas share\n  midas --file design.midas exec <rpc_method> [params_json]\n  midas mcp [--file design.midas] [--duration 15m|1h|4h|24h] [--access read|comment|edit]\n  midas --file design.midas render -o out.png [--page <id>] [--scale <n>] [--som]\n  midas --file design.midas unpack -o <dir>\n  midas pack --dir <dir> -o out.midas"
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("{}", usage());
        std::process::exit(1);
    }

    let mut file: Option<PathBuf> = None;
    let mut dir: Option<PathBuf> = None;
    let mut out: Option<PathBuf> = None;
    let mut page: Option<String> = None;
    let mut scale: f32 = 1.0;
    let mut som = false;
    let mut duration = "4h".to_string();
    let mut access = "edit".to_string();
    let mut doc_name = "Untitled".to_string();
    let mut subcmd: Option<String> = None;
    let mut extras: Vec<String> = Vec::new();

    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--file" | "-f" => {
                i += 1;
                file = args.get(i).map(PathBuf::from);
            }
            "--dir" | "-d" => {
                i += 1;
                dir = args.get(i).map(PathBuf::from);
            }
            "-o" | "--out" => {
                i += 1;
                out = args.get(i).map(PathBuf::from);
            }
            "--page" => {
                i += 1;
                page = args.get(i).cloned();
            }
            "--scale" => {
                i += 1;
                if let Some(s) = args.get(i) {
                    scale = s.parse::<f32>().unwrap_or(1.0);
                }
            }
            "--som" => {
                som = true;
            }
            "--duration" => {
                i += 1;
                if let Some(s) = args.get(i) {
                    duration = s.clone();
                }
            }
            "--access" => {
                i += 1;
                if let Some(s) = args.get(i) {
                    access = s.clone();
                }
            }
            "--name" => {
                i += 1;
                if let Some(s) = args.get(i) {
                    doc_name = s.clone();
                }
            }
            "-h" | "--help" => {
                println!("{}", usage());
                return;
            }
            other if subcmd.is_none() => subcmd = Some(other.to_string()),
            other => extras.push(other.to_string()),
        }
        i += 1;
    }

    let res = match subcmd.as_deref() {
        Some("new") => match out {
            Some(o) => run_new(o, &doc_name),
            _ => Err(format!("new requires -o <out.midas>\n{}", usage())),
        },
        Some("lint") => match file {
            Some(f) => run_lint(f),
            _ => Err(format!("lint requires --file <design.midas>\n{}", usage())),
        },
        Some("healthcheck") => run_healthcheck(),
        Some("stats") => match file {
            Some(f) => run_stats(f),
            _ => Err(format!("stats requires --file <design.midas>\n{}", usage())),
        },
        Some("share") => match file {
            Some(f) => run_share(f),
            _ => Err(format!("share requires --file <design.midas>\n{}", usage())),
        },
        Some("exec") => match (file, extras.first()) {
            (Some(f), Some(m)) => run_exec(f, m, extras.get(1).map(|s| s.as_str()).unwrap_or("{}")),
            _ => Err(format!("exec requires --file and <rpc_method>\n{}", usage())),
        },
        Some("mcp") => run_mcp(file, &duration, &access),
        Some("render") => match (file, out) {
            (Some(f), Some(o)) => run_render(f, o, page, scale, som),
            _ => Err(format!("render requires --file and -o\n{}", usage())),
        },
        Some("unpack") => match (file, out) {
            (Some(f), Some(o)) => run_unpack(f, o),
            _ => Err(format!("unpack requires --file and -o\n{}", usage())),
        },
        Some("pack") => match (dir, out) {
            (Some(d), Some(o)) => run_pack(d, o),
            _ => Err(format!("pack requires --dir and -o\n{}", usage())),
        },
        _ => Err(usage().to_string()),
    };

    if let Err(err) = res {
        eprintln!("error: {err}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn headless_render_emits_valid_png() {
        let raw = json!({
            "version": 2,
            "pages": [{
                "id": "p1",
                "name": "Demo",
                "nodes": [
                    { "id": "f1", "type": "frame", "name": "Card", "x": 0, "y": 0, "w": 160, "h": 90, "fill": "#1677ff", "radius": 12 }
                ]
            }]
        });
        let doc = Document::load(&raw.to_string()).expect("load doc");
        let (w, h, bytes) = render_page_png(&doc, &RenderOptions::default()).expect("render png");
        assert!(w >= 160 && h >= 90);
        assert_eq!(&bytes[..8], &[137, 80, 78, 71, 13, 10, 26, 10]);
        assert!(bytes.windows(4).any(|w| w == b"IHDR"));
        assert!(bytes.windows(4).any(|w| w == b"IDAT"));
        assert!(bytes.windows(4).any(|w| w == b"IEND"));
    }
}
