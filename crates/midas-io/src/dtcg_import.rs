//! W3C Design Tokens Community Group (DTCG) JSON importer preserving Midas variable types
//! (color, number, string, boolean, duration/easing motion, effect).

use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ImportedToken {
    pub path: String,
    pub token_type: String,
    pub value: String,
}

fn walk_group(prefix: &str, obj: &serde_json::Map<String, Value>, out: &mut Vec<ImportedToken>) {
    for (k, v) in obj {
        if k.starts_with('$') {
            continue;
        }
        let path = if prefix.is_empty() { k.clone() } else { format!("{prefix}/{k}") };
        if let Some(map) = v.as_object() {
            if let Some(raw_val) = map.get("$value") {
                let token_type = map
                    .get("$type")
                    .and_then(|t| t.as_str())
                    .unwrap_or("string")
                    .to_string();
                let value = match raw_val {
                    Value::String(s) => s.clone(),
                    other => other.to_string(),
                };
                out.push(ImportedToken { path, token_type, value });
            } else {
                walk_group(&path, map, out);
            }
        }
    }
}

/// Parses a W3C DTCG JSON document into flat Midas variable descriptors.
pub fn import_dtcg_tokens(json_str: &str) -> Result<Vec<ImportedToken>, String> {
    let val: Value = serde_json::from_str(json_str).map_err(|e| format!("invalid DTCG JSON: {e}"))?;
    let root = val.as_object().ok_or_else(|| "DTCG root must be an object".to_string())?;
    let mut out = Vec::new();
    walk_group("", root, &mut out);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn imports_nested_dtcg_tokens() {
        let raw = r##"{
            "color": {
                "primary": { "$type": "color", "$value": "#1677ff" },
                "bg": { "$type": "color", "$value": "#141416" }
            },
            "motion": {
                "fast": { "$type": "duration", "$value": "150ms" }
            }
        }"##;
        let tokens = import_dtcg_tokens(raw).unwrap();
        assert_eq!(tokens.len(), 3);
        assert_eq!(tokens[0].path, "color/primary");
        assert_eq!(tokens[0].value, "#1677ff");
        assert_eq!(tokens[2].token_type, "duration");
    }
}
