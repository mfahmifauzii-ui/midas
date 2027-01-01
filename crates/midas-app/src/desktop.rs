//! Desktop native integration spec (Tauri / eframe) for Fase 8.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DesktopShellBackend {
    Tauri,
    Eframe,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopConfig {
    pub backend: DesktopShellBackend,
    pub frameless: bool,
    pub tab_strip_in_titlebar: bool,
    pub play_uses_webview: bool,
    pub offline_first: bool,
}

impl Default for DesktopConfig {
    fn default() -> Self {
        Self {
            backend: DesktopShellBackend::Tauri,
            frameless: true,
            tab_strip_in_titlebar: true,
            play_uses_webview: true,
            offline_first: true,
        }
    }
}
