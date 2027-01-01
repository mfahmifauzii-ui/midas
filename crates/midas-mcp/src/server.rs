//! JSON-RPC 2.0 MCP protocol dispatcher enforcing timed permissions, granular scopes,
//! numbered layer previews, and grouped `agentTurn` undo transactions.

use crate::permissions::McpSession;
use crate::preview::build_numbered_preview;
use crate::tools::{find_tool, mcp_tool_registry};
use crate::turn::AgentTurnTracker;
use midas_core::document::{Document, Record};
use midas_core::json::{stringify, Value as RawValue};
use midas_render::live_shaders::{validate_and_extract_uniforms, BUILTIN_SHADERS};
use midas_render::photo::{BUILTIN_LUTS, PHOTO_ADJUSTMENTS};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

pub const MCP_PROTOCOL_VERSION: &str = "2025-06-18";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommentEntry {
    pub id: String,
    pub page_id: String,
    pub frame_id: Option<String>,
    pub layer_id: Option<String>,
    pub author: String,
    pub text: String,
    pub created_at_ms: u64,
}

pub struct McpServer {
    pub session: McpSession,
    pub turns: AgentTurnTracker,
    pub comments: Vec<CommentEntry>,
    next_comment_id: u64,
}

fn raw_to_json(v: &RawValue) -> Value {
    serde_json::from_str(&stringify(v, 0)).unwrap_or(Value::Null)
}

fn json_to_raw(v: &Value) -> RawValue {
    midas_core::json::parse(&v.to_string()).unwrap_or(RawValue::Null)
}

impl McpServer {
    pub fn new(session: McpSession) -> Self {
        Self {
            session,
            turns: AgentTurnTracker::new(),
            comments: Vec::new(),
            next_comment_id: 1,
        }
    }

    pub fn handle_rpc(&mut self, doc: Option<&mut Document>, raw_json: &str, now_ms: u64) -> String {
        let req: Value = match serde_json::from_str(raw_json) {
            Ok(v) => v,
            Err(e) => {
                return json!({
                    "jsonrpc": "2.0",
                    "id": Value::Null,
                    "error": { "code": -32700, "message": format!("parse error: {e}") }
                })
                .to_string();
            }
        };

        let id = req.get("id").cloned().unwrap_or(Value::Null);
        let method = req.get("method").and_then(|v| v.as_str()).unwrap_or("");
        let params = req.get("params").cloned().unwrap_or_else(|| json!({}));

        let result = match method {
            "initialize" => Ok(json!({
                "protocolVersion": MCP_PROTOCOL_VERSION,
                "capabilities": {
                    "tools": { "listChanged": false }
                },
                "serverInfo": {
                    "name": "midas-mcp",
                    "version": env!("CARGO_PKG_VERSION"),
                },
                "session": {
                    "id": self.session.id,
                    "access": self.session.access.label(),
                    "duration": self.session.duration.label(),
                    "expiresAtMs": self.session.expires_at_ms,
                }
            })),
            "notifications/initialized" | "ping" => Ok(json!({})),
            "tools/list" => {
                let tools: Vec<Value> = mcp_tool_registry()
                    .into_iter()
                    .map(|t| t.as_protocol_json())
                    .collect();
                Ok(json!({ "tools": tools }))
            }
            "lint/rules" => {
                let rules = crate::lint_catalog::full_rule_catalog();
                Ok(json!({ "count": rules.len(), "rules": rules }))
            }
            "tools/call" => self.call_tool(doc, &params, now_ms),
            other => Err((-32601, format!("method not found: {other}"))),
        };

        match result {
            Ok(value) => json!({ "jsonrpc": "2.0", "id": id, "result": value }).to_string(),
            Err((code, message)) => json!({
                "jsonrpc": "2.0",
                "id": id,
                "error": { "code": code, "message": message }
            })
            .to_string(),
        }
    }

    fn call_tool(
        &mut self,
        doc: Option<&mut Document>,
        params: &Value,
        now_ms: u64,
    ) -> Result<Value, (i32, String)> {
        let name = params
            .get("name")
            .and_then(|v| v.as_str())
            .ok_or((-32602, "tools/call requires string 'name'".to_string()))?;
        let args = params
            .get("arguments")
            .cloned()
            .unwrap_or_else(|| json!({}));

        let spec = find_tool(name).ok_or((-32602, format!("unknown MCP tool '{name}'")))?;

        let page_id = args.get("page_id").and_then(|v| v.as_str());
        let frame_id = args.get("frame_id").and_then(|v| v.as_str());
        let layer_id = args.get("layer_id").and_then(|v| v.as_str());

        if let Err(reason) =
            self.session
                .authorize(spec.access, page_id, frame_id, layer_id, now_ms)
        {
            return Ok(json!({
                "isError": true,
                "content": [{ "type": "text", "text": reason }]
            }));
        }

        let payload = self.exec_tool(name, doc, &args, page_id, frame_id, layer_id, now_ms);
        match payload {
            Ok(data) => Ok(json!({
                "isError": false,
                "content": [{ "type": "text", "text": data.to_string() }],
                "structuredContent": data,
            })),
            Err(err) => Ok(json!({
                "isError": true,
                "content": [{ "type": "text", "text": err }],
            })),
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn exec_tool(
        &mut self,
        name: &str,
        mut doc: Option<&mut Document>,
        args: &Value,
        page_id: Option<&str>,
        frame_id: Option<&str>,
        layer_id: Option<&str>,
        now_ms: u64,
    ) -> Result<Value, String> {
        match name {
            "get_file" => {
                let d = doc.as_deref().ok_or("no active document loaded")?;
                let pages_slice = d.pages.as_deref().unwrap_or(&[]);
                let pages: Vec<Value> = pages_slice
                    .iter()
                    .map(|p| {
                        let nodes = p.nodes.as_deref().unwrap_or(&[]);
                        let frames: Vec<Value> = nodes
                            .iter()
                            .filter(|n| {
                                n.parent_id.as_ref().and_then(|x| x.as_deref()).is_none()
                                    && n.kind.as_deref() == Some("frame")
                            })
                            .map(|n| {
                                json!({
                                    "id": n.id,
                                    "name": n.name,
                                    "w": n.w,
                                    "h": n.h,
                                })
                            })
                            .collect();
                        json!({
                            "id": p.id,
                            "name": p.name,
                            "layerCount": nodes.len(),
                            "frames": frames,
                        })
                    })
                    .collect();
                Ok(json!({ "pages": pages, "pageCount": pages_slice.len() }))
            }
            "get_page" => {
                let d = doc.as_deref().ok_or("no active document loaded")?;
                let pid = page_id.ok_or("page_id is required")?;
                let page = d
                    .pages
                    .iter()
                    .flatten()
                    .find(|p| p.id.as_deref() == Some(pid))
                    .ok_or_else(|| format!("page '{pid}' not found"))?;
                let nodes: Vec<Value> = page
                    .nodes
                    .as_deref()
                    .unwrap_or(&[])
                    .iter()
                    .filter(|n| layer_id.is_none_or(|lid| n.id.as_deref() == Some(lid)))
                    .map(|n| {
                        json!({
                            "id": n.id,
                            "parentId": n.parent_id.as_ref().and_then(|p| p.as_deref()),
                            "type": n.kind,
                            "name": n.name,
                            "x": n.x,
                            "y": n.y,
                            "w": n.w,
                            "h": n.h,
                        })
                    })
                    .collect();
                Ok(json!({ "pageId": page.id, "name": page.name, "layers": nodes }))
            }
            "get_numbered_preview" => {
                let d = doc.as_deref().ok_or("no active document loaded")?;
                let pid = page_id.ok_or("page_id is required")?;
                let max_layers = args
                    .get("max_layers")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(120) as usize;
                let preview = build_numbered_preview(d, pid, layer_id, max_layers)?;
                serde_json::to_value(preview).map_err(|e| e.to_string())
            }
            "list_variables" => {
                let d = doc.as_deref().ok_or("no active document loaded")?;
                let vars = d
                    .other("variables")
                    .map(raw_to_json)
                    .unwrap_or_else(|| json!({}));
                Ok(json!({ "variables": vars }))
            }
            "list_photo_adjustments" => Ok(json!({
                "adjustments": &PHOTO_ADJUSTMENTS[..],
                "luts": &BUILTIN_LUTS[..],
            })),
            "list_live_shaders" => Ok(json!({
                "shaders": &BUILTIN_SHADERS[..],
            })),
            "get_behavior" => {
                let d = doc.as_deref().ok_or("no active document loaded")?;
                let pid = page_id.ok_or("page_id is required")?;
                let lid = layer_id.ok_or("layer_id is required")?;
                let page = d
                    .pages
                    .iter()
                    .flatten()
                    .find(|p| p.id.as_deref() == Some(pid))
                    .ok_or_else(|| format!("page '{pid}' not found"))?;
                let node = page
                    .nodes
                    .as_deref()
                    .unwrap_or(&[])
                    .iter()
                    .find(|n| n.id.as_deref() == Some(lid))
                    .ok_or_else(|| format!("layer '{lid}' not found"))?;
                let behavior = node
                    .member("behavior")
                    .map(|v| raw_to_json(&v))
                    .unwrap_or(Value::Null);
                Ok(json!({
                    "layerId": node.id,
                    "behavior": behavior,
                }))
            }
            "list_comments" => {
                let filtered: Vec<&CommentEntry> = self
                    .comments
                    .iter()
                    .filter(|c| page_id.is_none_or(|p| c.page_id == p))
                    .filter(|c| layer_id.is_none_or(|l| c.layer_id.as_deref() == Some(l)))
                    .collect();
                Ok(json!({ "comments": filtered }))
            }
            "add_comment" => {
                let pid = page_id.ok_or("page_id is required")?.to_string();
                let text = args
                    .get("text")
                    .and_then(|v| v.as_str())
                    .filter(|s| !s.trim().is_empty())
                    .ok_or("non-empty 'text' is required")?
                    .to_string();
                let entry = CommentEntry {
                    id: format!("cmt-{}", self.next_comment_id),
                    page_id: pid,
                    frame_id: frame_id.map(str::to_string),
                    layer_id: layer_id.map(str::to_string),
                    author: self.session.agent_name.clone(),
                    text,
                    created_at_ms: now_ms,
                };
                self.next_comment_id += 1;
                self.comments.push(entry.clone());
                Ok(json!({ "comment": entry }))
            }
            "apply_live_shader" => {
                let turn = self
                    .turns
                    .begin(&self.session.agent_name, "apply_live_shader", now_ms);
                self.turns.record_call(name, layer_id);
                if let Some(wgsl) = args.get("wgsl").and_then(|v| v.as_str()) {
                    let validation = validate_and_extract_uniforms(wgsl);
                    if !validation.valid {
                        return Err(format!("invalid WGSL shader: {:?}", validation.errors));
                    }
                    let d = doc.as_deref_mut().ok_or("no active document loaded")?;
                    let pid = page_id.ok_or("page_id is required")?;
                    let lid = layer_id.ok_or("layer_id is required")?;
                    let page = d
                        .pages
                        .iter_mut()
                        .flatten()
                        .find(|p| p.id.as_deref() == Some(pid))
                        .ok_or_else(|| format!("page '{pid}' not found"))?;
                    let node = page
                        .nodes
                        .as_deref_mut()
                        .unwrap_or(&mut [])
                        .iter_mut()
                        .find(|n| n.id.as_deref() == Some(lid))
                        .ok_or_else(|| format!("layer '{lid}' not found"))?;
                    let val = json!({
                        "shaderId": args.get("shader_id").cloned().unwrap_or(json!("custom")),
                        "wgsl": wgsl,
                        "uniforms": validation.uniforms,
                    });
                    node.set_member("shaderFill", json_to_raw(&val), None);
                    Ok(json!({ "ok": true, "agentTurn": turn.label, "uniforms": validation.uniforms }))
                } else {
                    Ok(json!({ "ok": true, "agentTurn": turn.label }))
                }
            }
            "apply_photo_adjustment" => {
                let turn = self
                    .turns
                    .begin(&self.session.agent_name, "apply_photo_adjustment", now_ms);
                self.turns.record_call(name, layer_id);
                let d = doc.as_deref_mut().ok_or("no active document loaded")?;
                let pid = page_id.ok_or("page_id is required")?;
                let lid = layer_id.ok_or("layer_id is required")?;
                let page = d
                    .pages
                    .iter_mut()
                    .flatten()
                    .find(|p| p.id.as_deref() == Some(pid))
                    .ok_or_else(|| format!("page '{pid}' not found"))?;
                let node = page
                    .nodes
                    .as_deref_mut()
                    .unwrap_or(&mut [])
                    .iter_mut()
                    .find(|n| n.id.as_deref() == Some(lid))
                    .ok_or_else(|| format!("layer '{lid}' not found"))?;
                let mut stack = node
                    .other("photoAdjustments")
                    .map(raw_to_json)
                    .and_then(|v| v.as_array().cloned())
                    .unwrap_or_default();
                stack.push(args.clone());
                node.set_member("photoAdjustments", json_to_raw(&Value::Array(stack)), None);
                Ok(json!({ "ok": true, "agentTurn": turn.label }))
            }
            "set_layout" | "set_behavior_prop" | "set_variable_value" | "apply_changes" => {
                let summary = args
                    .get("summary")
                    .and_then(|v| v.as_str())
                    .unwrap_or(name);
                let turn = self.turns.begin(&self.session.agent_name, summary, now_ms);
                self.turns.record_call(name, layer_id);
                if name == "set_layout" {
                    let d = doc.as_deref_mut().ok_or("no active document loaded")?;
                    let pid = page_id.ok_or("page_id is required")?;
                    let lid = layer_id.ok_or("layer_id is required")?;
                    let page = d
                        .pages
                        .iter_mut()
                        .flatten()
                        .find(|p| p.id.as_deref() == Some(pid))
                        .ok_or_else(|| format!("page '{pid}' not found"))?;
                    let node = page
                        .nodes
                        .as_deref_mut()
                        .unwrap_or(&mut [])
                        .iter_mut()
                        .find(|n| n.id.as_deref() == Some(lid))
                        .ok_or_else(|| format!("layer '{lid}' not found"))?;
                    if let Some(layout) = args.get("layout") {
                        node.set_member("layout", json_to_raw(layout), None);
                    }
                    if let Some(gap) = args.get("gap") {
                        node.set_member("gap", json_to_raw(gap), None);
                    }
                }
                Ok(json!({
                    "ok": true,
                    "tool": name,
                    "agentTurn": turn.label,
                    "turnId": turn.id,
                }))
            }
            _ => Err(format!("tool '{name}' not implemented")),
        }
    }
}
