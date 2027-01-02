//! Midas unified Bleed-style tools state machine (Fase 5).
//! Single Rust state machine handling layout/vector, photo selection/masking,
//! brush/clone/liquify, and interactive paint/shader handles with atomic undo/redo labels.
pub mod brush;
pub mod dcel_vector;
pub mod handles;
pub mod selection;
pub mod snapping;
pub mod trace;
pub mod vector;
pub mod vector_fx;
pub mod vector_ops;
pub mod vector_suite;

use serde::{Deserialize, Serialize};
use vector::Point;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum EditorMode {
    Vector,
    Design,
    Photo,
    Code,
    Develop,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum ToolKind {
    // Layout & Vector (12)
    Select,
    Hand,
    Scale,
    Frame,
    Section,
    Rect,
    Ellipse,
    Line,
    Pen,
    Pencil,
    Text,
    Eyedropper,
    Slice,
    // Photo Retouching & Selection (7)
    MarqueeRect,
    MarqueeEllipse,
    Lasso,
    MagicSelect,
    SubjectSelect,
    QuickMask,
    MaskRefine,
    // Brush & Warp (6)
    Brush,
    Eraser,
    Dodge,
    Burn,
    CloneStamp,
    Healing,
    Liquify,
    // Interactive Handles (2)
    GradientHandle,
    CropHandle,
    ShaderHandle,
}

pub const ALL_TOOLS: [ToolKind; 30] = [
    ToolKind::Select, ToolKind::Hand, ToolKind::Scale, ToolKind::Frame, ToolKind::Section,
    ToolKind::Rect, ToolKind::Ellipse, ToolKind::Line, ToolKind::Pen, ToolKind::Pencil,
    ToolKind::Text, ToolKind::Eyedropper, ToolKind::Slice,
    ToolKind::MarqueeRect, ToolKind::MarqueeEllipse, ToolKind::Lasso, ToolKind::MagicSelect,
    ToolKind::SubjectSelect, ToolKind::QuickMask, ToolKind::MaskRefine,
    ToolKind::Brush, ToolKind::Eraser, ToolKind::Dodge, ToolKind::Burn,
    ToolKind::CloneStamp, ToolKind::Healing, ToolKind::Liquify,
    ToolKind::GradientHandle, ToolKind::CropHandle, ToolKind::ShaderHandle,
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum MachinePhase {
    Idle,
    Dragging,
    DrawingPath,
    Selecting,
    Painting,
    Warping,
    HandleDrag,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum ToolEvent {
    PointerDown { x: f64, y: f64, shift: bool, alt: bool },
    PointerMove { x: f64, y: f64, shift: bool, alt: bool },
    PointerUp { x: f64, y: f64 },
    Cancel,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(tag = "action", rename_all = "camelCase")]
pub enum ToolAction {
    None,
    BeginTx { label: String, phase: MachinePhase },
    Update { from: Point, to: Point, phase: MachinePhase },
    CommitTx { label: String },
    CancelTx,
}

pub struct ToolMachine {
    pub mode: EditorMode,
    pub tool: ToolKind,
    pub phase: MachinePhase,
    pub start: Option<Point>,
    pub current: Option<Point>,
    pub quick_mask: bool,
    pending_label: Option<String>,
}

impl Default for ToolMachine {
    fn default() -> Self {
        Self::new()
    }
}

impl ToolMachine {
    pub fn new() -> Self {
        Self {
            mode: EditorMode::Design,
            tool: ToolKind::Select,
            phase: MachinePhase::Idle,
            start: None,
            current: None,
            quick_mask: false,
            pending_label: None,
        }
    }

    pub fn set_mode(&mut self, mode: EditorMode) {
        self.mode = mode;
        self.cancel();
    }

    pub fn set_tool(&mut self, tool: ToolKind) {
        self.tool = tool;
        if tool == ToolKind::QuickMask {
            self.quick_mask = !self.quick_mask;
        }
        self.cancel();
    }

    fn phase_and_label(&self) -> (MachinePhase, &'static str) {
        match self.tool {
            ToolKind::Pen | ToolKind::Pencil => (MachinePhase::DrawingPath, "Draw path"),
            ToolKind::MarqueeRect | ToolKind::MarqueeEllipse | ToolKind::Lasso
            | ToolKind::MagicSelect | ToolKind::SubjectSelect | ToolKind::MaskRefine => (MachinePhase::Selecting, "Update selection"),
            ToolKind::Brush | ToolKind::Eraser | ToolKind::Dodge | ToolKind::Burn
            | ToolKind::CloneStamp | ToolKind::Healing => (MachinePhase::Painting, "Brush stroke"),
            ToolKind::Liquify => (MachinePhase::Warping, "Liquify warp"),
            ToolKind::GradientHandle | ToolKind::CropHandle | ToolKind::ShaderHandle => (MachinePhase::HandleDrag, "Adjust handle"),
            ToolKind::Frame | ToolKind::Section => (MachinePhase::Dragging, "Create container"),
            ToolKind::Rect | ToolKind::Ellipse | ToolKind::Line | ToolKind::Text => (MachinePhase::Dragging, "Create layer"),
            ToolKind::Scale => (MachinePhase::Dragging, "Scale selection"),
            ToolKind::Hand | ToolKind::Eyedropper | ToolKind::Slice | ToolKind::QuickMask | ToolKind::Select => (MachinePhase::Dragging, "Transform selection"),
        }
    }

    pub fn cancel(&mut self) -> ToolAction {
        let had_tx = self.pending_label.take().is_some();
        self.phase = MachinePhase::Idle;
        self.start = None;
        self.current = None;
        if had_tx { ToolAction::CancelTx } else { ToolAction::None }
    }

    pub fn handle(&mut self, event: ToolEvent) -> ToolAction {
        match event {
            ToolEvent::PointerDown { x, y, .. } => {
                let pt = Point { x, y };
                let (phase, label) = self.phase_and_label();
                self.phase = phase.clone();
                self.start = Some(pt);
                self.current = Some(pt);
                self.pending_label = Some(label.to_string());
                ToolAction::BeginTx { label: label.to_string(), phase }
            }
            ToolEvent::PointerMove { x, y, .. } => {
                if self.phase == MachinePhase::Idle {
                    return ToolAction::None;
                }
                let to = Point { x, y };
                let from = self.start.unwrap_or(to);
                self.current = Some(to);
                ToolAction::Update { from, to, phase: self.phase.clone() }
            }
            ToolEvent::PointerUp { .. } => {
                let label = self.pending_label.take();
                self.phase = MachinePhase::Idle;
                self.start = None;
                self.current = None;
                match label {
                    Some(l) => ToolAction::CommitTx { label: l },
                    None => ToolAction::None,
                }
            }
            ToolEvent::Cancel => self.cancel(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use brush::{LiquifyMesh, LiquifyMode, interpolate_stroke};
    use handles::{gradient_handles, shader_handle_value};
    use selection::{feather_mask, point_in_polygon};
    use snapping::{Rect, compute_snap};
    use vector::simplify_polyline;

    #[test]
    fn state_machine_runs_atomic_tool_lifecycle() {
        let mut m = ToolMachine::new();
        assert_eq!(ALL_TOOLS.len(), 30);
        m.set_tool(ToolKind::Liquify);
        assert!(matches!(m.handle(ToolEvent::PointerDown { x: 10.0, y: 10.0, shift: false, alt: false }), ToolAction::BeginTx { phase: MachinePhase::Warping, .. }));
        assert!(matches!(m.handle(ToolEvent::PointerMove { x: 20.0, y: 15.0, shift: false, alt: false }), ToolAction::Update { phase: MachinePhase::Warping, .. }));
        assert_eq!(m.handle(ToolEvent::PointerUp { x: 20.0, y: 15.0 }), ToolAction::CommitTx { label: "Liquify warp".into() });
        assert_eq!(m.phase, MachinePhase::Idle);
    }

    #[test]
    fn smart_guides_snap_edges_and_centers() {
        let target = Rect { x: 102.0, y: 50.0, w: 80.0, h: 40.0 };
        let sibling = Rect { x: 100.0, y: 120.0, w: 80.0, h: 40.0 };
        let res = compute_snap(target, &[sibling], 4.0);
        assert!((res.dx - (-2.0)).abs() < 1e-6);
        assert!(!res.guides.is_empty());
    }

    #[test]
    fn vector_simplify_and_selection_feather_work() {
        let pts = vec![Point { x: 0.0, y: 0.0 }, Point { x: 5.0, y: 0.1 }, Point { x: 10.0, y: 0.0 }];
        assert_eq!(simplify_polyline(&pts, 0.5).len(), 2);
        let poly = vec![Point { x: 0.0, y: 0.0 }, Point { x: 10.0, y: 0.0 }, Point { x: 10.0, y: 10.0 }, Point { x: 0.0, y: 10.0 }];
        assert!(point_in_polygon(Point { x: 5.0, y: 5.0 }, &poly));
        assert!(!point_in_polygon(Point { x: 20.0, y: 5.0 }, &poly));
        let mask = [0u8, 0, 0, 0, 255, 0, 0, 0, 0];
        let soft = feather_mask(&mask, 3, 3, 1);
        assert!(soft[0] > 0 && soft[4] < 255);
    }

    #[test]
    fn brush_liquify_and_handles_work() {
        let dabs = interpolate_stroke(Point { x: 0.0, y: 0.0 }, Point { x: 20.0, y: 0.0 }, 5.0, 0.8);
        assert_eq!(dabs.len(), 4);
        let mut mesh = LiquifyMesh::new(8, 8);
        mesh.apply_brush(0.5, 0.5, 0.1, 0.0, 0.4, 1.0, LiquifyMode::Push);
        assert!(mesh.offsets.iter().any(|o| o[0] > 0.0));
        let handles = gradient_handles("radial", 0.0, 0.0, 100.0, 100.0, 0.0);
        assert_eq!(handles.len(), 2);
        assert!((shader_handle_value(0.5, 0.0, 10.0) - 5.0).abs() < 1e-6);
    }
}
