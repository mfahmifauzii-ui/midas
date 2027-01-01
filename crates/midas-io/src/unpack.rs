//! Deterministic git-diffable `.midas` unpacked folder format (Fase 5).
//! Writes `project.midas.json`, `pages/<idx>-<slug>.json`, and `tokens.json` — and packs them back losslessly.
//! Midas keeps `.midas` as its sole format (never `.bleed`).
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct UnpackedFile {
    pub path: String,
    pub content: String,
}

fn slugify(name: &str) -> String {
    let s: String = name
        .to_ascii_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect();
    let trimmed = s.trim_matches('-').to_string();
    if trimmed.is_empty() { "page".into() } else { trimmed }
}

/// Splits a `.midas` JSON document into deterministic plain-text files suitable for git diff/commit.
pub fn unpack_midas_to_files(doc_json: &str) -> Result<Vec<UnpackedFile>, String> {
    let mut root: Value = serde_json::from_str(doc_json).map_err(|e| format!("invalid .midas json: {e}"))?;
    let obj = root.as_object_mut().ok_or_else(|| ".midas root must be an object".to_string())?;
    let mut files = Vec::new();
    let mut page_manifest = Vec::new();

    if let Some(pages_val) = obj.remove("pages") {
        let pages = pages_val.as_array().ok_or_else(|| "pages must be an array".to_string())?;
        for (i, page) in pages.iter().enumerate() {
            let name = page.get("name").and_then(|v| v.as_str()).unwrap_or("page");
            let rel = format!("pages/{:02}-{}.json", i + 1, slugify(name));
            files.push(UnpackedFile {
                path: rel.clone(),
                content: serde_json::to_string_pretty(page).map_err(|e| e.to_string())?,
            });
            page_manifest.push(Value::String(rel));
        }
    }
    if let Some(vars) = obj.remove("variables") {
        files.push(UnpackedFile {
            path: "tokens.json".into(),
            content: serde_json::to_string_pretty(&vars).map_err(|e| e.to_string())?,
        });
    }
    obj.insert("pageFiles".into(), Value::Array(page_manifest));
    files.insert(0, UnpackedFile {
        path: "project.midas.json".into(),
        content: serde_json::to_string_pretty(&root).map_err(|e| e.to_string())?,
    });
    Ok(files)
}

/// Repacks an unpacked `.midas` folder back into a single `.midas` JSON string.
pub fn pack_files_to_midas(files: &[UnpackedFile]) -> Result<String, String> {
    let map: BTreeMap<&str, &str> = files.iter().map(|f| (f.path.as_str(), f.content.as_str())).collect();
    let proj_raw = map.get("project.midas.json").ok_or_else(|| "missing project.midas.json".to_string())?;
    let mut root: Value = serde_json::from_str(proj_raw).map_err(|e| e.to_string())?;
    let obj = root.as_object_mut().ok_or_else(|| "project.midas.json must be an object".to_string())?;

    let mut pages = Vec::new();
    if let Some(Value::Array(list)) = obj.remove("pageFiles") {
        for p in list {
            let rel = p.as_str().ok_or_else(|| "invalid pageFile path".to_string())?;
            let raw = map.get(rel).ok_or_else(|| format!("missing page file {rel}"))?;
            let page_val: Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
            pages.push(page_val);
        }
    }
    obj.insert("pages".into(), Value::Array(pages));

    if let Some(tok_raw) = map.get("tokens.json") {
        let vars: Value = serde_json::from_str(tok_raw).map_err(|e| e.to_string())?;
        obj.insert("variables".into(), vars);
    }
    serde_json::to_string_pretty(&root).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_midas_unpack_and_pack_losslessly() {
        let src = r#"{"version":2,"pages":[{"id":"p1","name":"Home Screen","nodes":[{"id":"n1","type":"frame"}]}],"variables":{"items":[{"id":"v1","name":"primary"}]}}"#;
        let files = unpack_midas_to_files(src).unwrap();
        assert_eq!(files[0].path, "project.midas.json");
        assert!(files.iter().any(|f| f.path == "pages/01-home-screen.json"));
        assert!(files.iter().any(|f| f.path == "tokens.json"));

        let repacked = pack_files_to_midas(&files).unwrap();
        let a: Value = serde_json::from_str(src).unwrap();
        let b: Value = serde_json::from_str(&repacked).unwrap();
        assert_eq!(a, b);
    }
}
