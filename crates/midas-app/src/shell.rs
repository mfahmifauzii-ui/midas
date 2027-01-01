//! Rust shell & panel state model for migrating DOM panels to `egui`.
//! Covers Layers, Design, Behavior, Prototype, Variables, Assets, Shader Editor,
//! Photo Adjustments, menus, pickers, and floating windows.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum StudioMode {
    Vector,
    Design,
    Photo,
    Code,
    Develop,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PanelId {
    Layers,
    Design,
    Behavior,
    Prototype,
    Variables,
    Assets,
    ShaderEditor,
    PhotoAdjustments,
    Inspect,
}

pub const ALL_PANELS: [PanelId; 9] = [
    PanelId::Layers,
    PanelId::Design,
    PanelId::Behavior,
    PanelId::Prototype,
    PanelId::Variables,
    PanelId::Assets,
    PanelId::ShaderEditor,
    PanelId::PhotoAdjustments,
    PanelId::Inspect,
];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FloatingWindow {
    pub id: String,
    pub title: String,
    pub panel: PanelId,
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    pub z_order: u32,
    pub open: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppShellState {
    pub mode: StudioMode,
    pub left_panel: PanelId,
    pub right_panel: PanelId,
    pub active_menu: Option<String>,
    pub active_picker: Option<String>,
    pub floating_windows: BTreeMap<String, FloatingWindow>,
    next_z: u32,
    pub migrated_panels: Vec<PanelId>,
}

impl Default for AppShellState {
    fn default() -> Self {
        Self {
            mode: StudioMode::Design,
            left_panel: PanelId::Layers,
            right_panel: PanelId::Design,
            active_menu: None,
            active_picker: None,
            floating_windows: BTreeMap::new(),
            next_z: 1,
            migrated_panels: ALL_PANELS.to_vec(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum AppAction {
    SetMode { mode: StudioMode },
    SetRightPanel { panel: PanelId },
    SetLeftPanel { panel: PanelId },
    OpenMenu { id: String },
    CloseMenu,
    OpenPicker { id: String },
    ClosePicker,
    OpenWindow { id: String, title: String, panel: PanelId, x: f32, y: f32, w: f32, h: f32 },
    FocusWindow { id: String },
    CloseWindow { id: String },
}

impl AppShellState {
    pub fn dispatch(&mut self, action: AppAction) {
        match action {
            AppAction::SetMode { mode } => {
                self.mode = mode;
                self.right_panel = match mode {
                    StudioMode::Vector => PanelId::Design,
                    StudioMode::Design => PanelId::Design,
                    StudioMode::Photo => PanelId::PhotoAdjustments,
                    StudioMode::Code => PanelId::Inspect,
                    StudioMode::Develop => PanelId::PhotoAdjustments,
                };
            }
            AppAction::SetRightPanel { panel } => self.right_panel = panel,
            AppAction::SetLeftPanel { panel } => self.left_panel = panel,
            AppAction::OpenMenu { id } => self.active_menu = Some(id),
            AppAction::CloseMenu => self.active_menu = None,
            AppAction::OpenPicker { id } => self.active_picker = Some(id),
            AppAction::ClosePicker => self.active_picker = None,
            AppAction::OpenWindow { id, title, panel, x, y, w, h } => {
                let z = self.next_z;
                self.next_z += 1;
                self.floating_windows.insert(
                    id.clone(),
                    FloatingWindow { id, title, panel, x, y, w, h, z_order: z, open: true },
                );
            }
            AppAction::FocusWindow { id } => {
                if let Some(win) = self.floating_windows.get_mut(&id) {
                    win.z_order = self.next_z;
                    self.next_z += 1;
                }
            }
            AppAction::CloseWindow { id } => {
                if let Some(win) = self.floating_windows.get_mut(&id) {
                    win.open = false;
                }
            }
        }
    }
}
