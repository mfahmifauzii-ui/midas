//! Midas MCP Server Core (Fase 6) — Bleed-style timed permissions, granular scopes,
//! numbered layer previews, and one-click `agentTurn` undo grouping.

pub mod a11y_color;
pub mod lint;
pub mod lint_catalog;
pub mod permissions;
pub mod preview;
pub mod server;
pub mod tools;
pub mod turn;

pub use permissions::{make_session_token, AccessLevel, DurationPreset, McpSession, ResourceScope};
pub use preview::{build_numbered_preview, NumberedLayerItem, NumberedPreview};
pub use server::{CommentEntry, McpServer, MCP_PROTOCOL_VERSION};
pub use tools::{find_tool, mcp_tool_registry, McpToolSpec};
pub use turn::{AgentTurnRecord, AgentTurnTracker};

#[cfg(test)]
mod tests {
    use super::*;
    use midas_core::document::Document;
    use serde_json::json;
    use std::collections::BTreeSet;

    fn sample_doc() -> Document {
        let raw = json!({
            "version": 2,
            "pages": [
                {
                    "id": "p1",
                    "name": "Home",
                    "nodes": [
                        { "id": "f1", "type": "frame", "name": "Hero", "x": 10, "y": 20, "w": 320, "h": 200 },
                        { "id": "t1", "parentId": "f1", "type": "text", "name": "Title", "x": 16, "y": 16, "w": 200, "h": 32, "text": "Hello" },
                        { "id": "b1", "parentId": "f1", "type": "frame", "name": "CTA", "x": 16, "y": 64, "w": 120, "h": 40 }
                    ]
                },
                {
                    "id": "p2",
                    "name": "Settings",
                    "nodes": [
                        { "id": "f2", "type": "frame", "name": "Panel", "x": 0, "y": 0, "w": 400, "h": 300 }
                    ]
                }
            ]
        });
        Document::load(&raw.to_string()).expect("load sample doc")
    }

    #[test]
    fn timed_permissions_expire_and_revoke() {
        let now = 1_000_000u64;
        let mut s = McpSession::new(
            "s1",
            make_session_token(1, now),
            "Claude Code",
            AccessLevel::Edit,
            DurationPreset::M15,
            ResourceScope::unrestricted(),
            now,
        );
        assert!(s.is_active(now));
        assert!(s.authorize(AccessLevel::Edit, Some("p1"), None, None, now + 1000).is_ok());
        assert!(s.authorize(AccessLevel::Read, None, None, None, now + DurationPreset::M15.ms()).is_err());

        s.revoke(now + 5000);
        assert!(!s.is_active(now + 5000));
        assert!(s.authorize(AccessLevel::Read, None, None, None, now + 5000).is_err());
    }

    #[test]
    fn granular_access_and_scope_enforced() {
        let now = 10_000u64;
        let mut scope = ResourceScope::default();
        scope.page_ids = BTreeSet::from(["p1".to_string()]);
        scope.layer_ids = BTreeSet::from(["b1".to_string()]);

        let read_s = McpSession::new("r", "t", "Cursor", AccessLevel::Read, DurationPreset::H4, scope.clone(), now);
        assert!(read_s.authorize(AccessLevel::Read, Some("p1"), None, Some("b1"), now).is_ok());
        assert!(read_s.authorize(AccessLevel::Comment, Some("p1"), None, Some("b1"), now).is_err());
        assert!(read_s.authorize(AccessLevel::Edit, Some("p1"), None, Some("b1"), now).is_err());

        let edit_s = McpSession::new("e", "t", "Cursor", AccessLevel::Edit, DurationPreset::H4, scope, now);
        assert!(edit_s.authorize(AccessLevel::Edit, Some("p1"), None, Some("b1"), now).is_ok());
        assert!(edit_s.authorize(AccessLevel::Edit, Some("p2"), None, Some("b1"), now).is_err());
        assert!(edit_s.authorize(AccessLevel::Edit, Some("p1"), None, Some("t1"), now).is_err());
    }

    #[test]
    fn numbered_preview_assigns_indices_and_svg_overlay() {
        let doc = sample_doc();
        let prev = build_numbered_preview(&doc, "p1", None, 50).expect("preview");
        assert_eq!(prev.total_layers, 3);
        assert_eq!(prev.items[0].number, 1);
        assert_eq!(prev.items[0].badge, "#1");
        assert_eq!(prev.items[0].id, "f1");
        assert_eq!(prev.items[1].x, 26.0); // 10 + 16
        assert_eq!(prev.by_number.get("2").map(String::as_str), Some("t1"));
        assert!(prev.svg_overlay.contains("data-layer-id=\"f1\""));
        assert!(prev.svg_overlay.contains("#3"));
    }

    #[test]
    fn rpc_dispatcher_groups_mutations_into_agent_turn() {
        let now = 5_000u64;
        let mut doc = sample_doc();
        let session = McpSession::new(
            "s1",
            "tok",
            "Claude",
            AccessLevel::Edit,
            DurationPreset::H4,
            ResourceScope::unrestricted(),
            now,
        );
        let mut srv = McpServer::new(session);

        let list_res: serde_json::Value =
            serde_json::from_str(&srv.handle_rpc(Some(&mut doc), r#"{"jsonrpc":"2.0","id":1,"method":"tools/list"}"#, now))
                .unwrap();
        let tools = list_res["result"]["tools"].as_array().unwrap();
        assert!(tools.len() >= 14);

        let call_res: serde_json::Value = serde_json::from_str(&srv.handle_rpc(
            Some(&mut doc),
            r#"{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"set_layout","arguments":{"page_id":"p1","layer_id":"f1","layout":"vertical","gap":12}}}"#,
            now + 100,
        ))
        .unwrap();
        assert_eq!(call_res["result"]["isError"], false);
        let structured = &call_res["result"]["structuredContent"];
        assert!(structured["agentTurn"].as_str().unwrap().starts_with("agentTurn:turn-1"));

        let committed = srv.turns.commit(now + 200).expect("commit turn");
        assert_eq!(committed.tool_calls, vec!["set_layout"]);
        assert_eq!(committed.touched_layer_ids, vec!["f1"]);
        assert_eq!(doc.pages.as_ref().unwrap()[0].nodes.as_ref().unwrap()[0].gap, Some(12.0));
    }
}
