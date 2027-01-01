//! Midas App Shell & Incremental Play Compiler (Fase 8).

pub mod desktop;
pub mod play_compiler;
pub mod shell;

pub use desktop::{DesktopConfig, DesktopShellBackend};
pub use play_compiler::{
    compile_play_snapshot, diff_play_snapshots, IncrementalPlayCompiler, PlayNodeSnapshot,
    PlayPatch, PlaySnapshot,
};
pub use shell::{AppAction, AppShellState, FloatingWindow, PanelId, StudioMode, ALL_PANELS};

#[cfg(test)]
mod tests {
    use super::*;
    use midas_core::document::Document;
    use serde_json::json;

    #[test]
    fn shell_state_switches_modes_and_floating_windows() {
        let mut shell = AppShellState::default();
        assert_eq!(shell.right_panel, PanelId::Design);
        assert_eq!(shell.migrated_panels.len(), 9);

        shell.dispatch(AppAction::SetMode { mode: StudioMode::Photo });
        assert_eq!(shell.right_panel, PanelId::PhotoAdjustments);

        shell.dispatch(AppAction::OpenWindow {
            id: "shader-1".into(),
            title: "Shader".into(),
            panel: PanelId::ShaderEditor,
            x: 120.0,
            y: 80.0,
            w: 520.0,
            h: 420.0,
        });
        assert!(shell.floating_windows["shader-1"].open);
        shell.dispatch(AppAction::CloseWindow { id: "shader-1".into() });
        assert!(!shell.floating_windows["shader-1"].open);
    }

    #[test]
    fn incremental_play_compiler_emits_minimal_patches() {
        let v1 = json!({
            "pages": [{
                "id": "p1",
                "nodes": [
                    { "id": "a", "type": "frame", "x": 0, "y": 0, "w": 100, "h": 50, "fill": "#111111" },
                    { "id": "b", "type": "text", "x": 10, "y": 10, "w": 80, "h": 20, "text": "Old" }
                ]
            }]
        });
        let v2 = json!({
            "pages": [{
                "id": "p1",
                "nodes": [
                    { "id": "a", "type": "frame", "x": 0, "y": 0, "w": 100, "h": 50, "fill": "#1677ff" },
                    { "id": "b", "type": "text", "x": 10, "y": 10, "w": 80, "h": 20, "text": "New" }
                ]
            }]
        });
        let doc1 = Document::load(&v1.to_string()).unwrap();
        let doc2 = Document::load(&v2.to_string()).unwrap();

        let mut compiler = IncrementalPlayCompiler::new();
        let first = compiler.compile_delta(&doc1, "p1").unwrap();
        assert_eq!(first.len(), 2);
        assert!(matches!(first[0], PlayPatch::Insert { .. }));

        let no_op = compiler.compile_delta(&doc1, "p1").unwrap();
        assert!(no_op.is_empty());

        let delta = compiler.compile_delta(&doc2, "p1").unwrap();
        assert_eq!(delta.len(), 2);
        assert!(matches!(delta[0], PlayPatch::UpdateStyle { .. }));
        assert!(matches!(delta[1], PlayPatch::UpdateText { .. }));
    }
}
