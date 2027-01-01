//! Timed session permissions and granular resource scopes (Read / Comment / Edit
//! plus optional page / frame / layer allowlists).

use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// Supported timed permission durations matching Bleed MCP.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DurationPreset {
    #[serde(rename = "15m")]
    M15,
    #[serde(rename = "1h")]
    H1,
    #[serde(rename = "4h")]
    H4,
    #[serde(rename = "24h")]
    H24,
}

impl Default for DurationPreset {
    fn default() -> Self {
        Self::H4
    }
}

impl DurationPreset {
    pub fn seconds(self) -> u64 {
        match self {
            Self::M15 => 15 * 60,
            Self::H1 => 60 * 60,
            Self::H4 => 4 * 60 * 60,
            Self::H24 => 24 * 60 * 60,
        }
    }

    pub fn ms(self) -> u64 {
        self.seconds() * 1000
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::M15 => "15m",
            Self::H1 => "1h",
            Self::H4 => "4h",
            Self::H24 => "24h",
        }
    }

    pub fn parse(raw: &str) -> Result<Self, String> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "15m" | "15min" => Ok(Self::M15),
            "1h" | "1hr" | "60m" => Ok(Self::H1),
            "4h" | "4hr" | "default" => Ok(Self::H4),
            "24h" | "24hr" | "1d" => Ok(Self::H24),
            other => Err(format!(
                "invalid MCP permission duration '{other}': expected 15m, 1h, 4h, or 24h"
            )),
        }
    }
}

/// Ordered access levels: Read < Comment < Edit.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AccessLevel {
    Read = 0,
    Comment = 1,
    Edit = 2,
}

impl AccessLevel {
    pub fn label(self) -> &'static str {
        match self {
            Self::Read => "read",
            Self::Comment => "comment",
            Self::Edit => "edit",
        }
    }

    pub fn parse(raw: &str) -> Result<Self, String> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "read" => Ok(Self::Read),
            "comment" => Ok(Self::Comment),
            "edit" | "write" => Ok(Self::Edit),
            other => Err(format!(
                "invalid MCP access level '{other}': expected read, comment, or edit"
            )),
        }
    }

    pub fn allows(self, required: AccessLevel) -> bool {
        self >= required
    }
}

/// Optional allowlists restricting which pages, frames, or layers an AI session may touch.
/// An empty set means "unrestricted on that dimension".
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResourceScope {
    #[serde(default)]
    pub page_ids: BTreeSet<String>,
    #[serde(default)]
    pub frame_ids: BTreeSet<String>,
    #[serde(default)]
    pub layer_ids: BTreeSet<String>,
}

impl ResourceScope {
    pub fn unrestricted() -> Self {
        Self::default()
    }

    pub fn allows_page(&self, page_id: &str) -> bool {
        self.page_ids.is_empty() || self.page_ids.contains(page_id)
    }

    pub fn allows_frame(&self, frame_id: &str) -> bool {
        self.frame_ids.is_empty() || self.frame_ids.contains(frame_id)
    }

    pub fn allows_layer(&self, layer_id: &str) -> bool {
        self.layer_ids.is_empty() || self.layer_ids.contains(layer_id)
    }

    /// Checks page, frame, and layer constraints together.
    /// Any provided identifier must be allowed by its corresponding allowlist.
    pub fn check(
        &self,
        page_id: Option<&str>,
        frame_id: Option<&str>,
        layer_id: Option<&str>,
    ) -> Result<(), String> {
        if let Some(pid) = page_id {
            if !self.allows_page(pid) {
                return Err(format!("scope denied: page '{pid}' is outside session allowlist"));
            }
        }
        if let Some(fid) = frame_id {
            if !self.allows_frame(fid) {
                return Err(format!("scope denied: frame '{fid}' is outside session allowlist"));
            }
        }
        if let Some(lid) = layer_id {
            if !self.allows_layer(lid) {
                return Err(format!("scope denied: layer '{lid}' is outside session allowlist"));
            }
        }
        Ok(())
    }

    /// If a page/frame/layer allowlist is active, reject tool calls that omit the target id.
    pub fn check_strict(
        &self,
        page_id: Option<&str>,
        frame_id: Option<&str>,
        layer_id: Option<&str>,
        required_level: AccessLevel,
    ) -> Result<(), String> {
        if required_level >= AccessLevel::Comment {
            if !self.page_ids.is_empty() && page_id.is_none() {
                return Err("scope denied: page_id is required when session is page-scoped".into());
            }
            if !self.frame_ids.is_empty() && frame_id.is_none() {
                return Err("scope denied: frame_id is required when session is frame-scoped".into());
            }
            if !self.layer_ids.is_empty() && layer_id.is_none() {
                return Err("scope denied: layer_id is required when session is layer-scoped".into());
            }
        }
        self.check(page_id, frame_id, layer_id)
    }
}

/// A timed, scoped MCP authorization session.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct McpSession {
    pub id: String,
    pub token: String,
    pub agent_name: String,
    pub access: AccessLevel,
    pub duration: DurationPreset,
    pub scope: ResourceScope,
    pub created_at_ms: u64,
    pub expires_at_ms: u64,
    pub revoked: bool,
    pub revoked_at_ms: Option<u64>,
}

impl McpSession {
    pub fn new(
        id: impl Into<String>,
        token: impl Into<String>,
        agent_name: impl Into<String>,
        access: AccessLevel,
        duration: DurationPreset,
        scope: ResourceScope,
        now_ms: u64,
    ) -> Self {
        Self {
            id: id.into(),
            token: token.into(),
            agent_name: agent_name.into(),
            access,
            duration,
            scope,
            created_at_ms: now_ms,
            expires_at_ms: now_ms.saturating_add(duration.ms()),
            revoked: false,
            revoked_at_ms: None,
        }
    }

    pub fn is_active(&self, now_ms: u64) -> bool {
        !self.revoked && now_ms < self.expires_at_ms
    }

    pub fn remaining_ms(&self, now_ms: u64) -> u64 {
        if !self.is_active(now_ms) {
            return 0;
        }
        self.expires_at_ms.saturating_sub(now_ms)
    }

    pub fn revoke(&mut self, now_ms: u64) {
        self.revoked = true;
        self.revoked_at_ms = Some(now_ms);
    }

    pub fn authorize(
        &self,
        required_level: AccessLevel,
        page_id: Option<&str>,
        frame_id: Option<&str>,
        layer_id: Option<&str>,
        now_ms: u64,
    ) -> Result<(), String> {
        if self.revoked {
            return Err(format!("session '{}' has been revoked", self.id));
        }
        if now_ms >= self.expires_at_ms {
            return Err(format!(
                "session '{}' expired (duration {})",
                self.id,
                self.duration.label()
            ));
        }
        if !self.access.allows(required_level) {
            return Err(format!(
                "access denied: session '{}' has '{}' access, tool requires '{}'",
                self.id,
                self.access.label(),
                required_level.label()
            ));
        }
        self.scope
            .check_strict(page_id, frame_id, layer_id, required_level)
    }
}

/// Generates a deterministic-format opaque session token without external RNG dependencies.
pub fn make_session_token(seed: u64, now_ms: u64) -> String {
    let mut x = seed ^ now_ms.rotate_left(17) ^ 0x9E37_79B9_7F4A_7C15;
    let mut hex = String::with_capacity(32);
    for _ in 0..4 {
        x = x.wrapping_mul(0xBF58_476D_1CE4_E5B9);
        x ^= x >> 31;
        x = x.wrapping_mul(0x94D0_49BB_1331_11EB);
        x ^= x >> 32;
        hex.push_str(&format!("{:016x}", x));
    }
    format!("mdmcp_{}", &hex[..24])
}
