//! Deterministic Agent-Only Design Lint Rules (Fase 7 — mirrors Bleed's `pkg/lint/`).
//! Covers 9 rule groups: Accessibility, Typography, Color, Layout, Surface, Structure, AI Slop, Genre, Process.
//! Never gates human designers; only checks AI agent turns when enabled.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum RuleGroup {
    Accessibility,
    Typography,
    Color,
    Layout,
    Surface,
    Structure,
    AiSlop,
    Genre,
    Process,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum RuleTier {
    Hard,
    Justifiable,
    Advisory,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LintIssue {
    pub code: String,
    pub group: RuleGroup,
    pub tier: RuleTier,
    pub node_id: Option<String>,
    pub message: String,
}

/// Computes relative luminance (WCAG 2.x) for an sRGB triple `0..=255`.
pub fn relative_luminance(r: u8, g: u8, b: u8) -> f64 {
    let ch = |v: u8| {
        let s = f64::from(v) / 255.0;
        if s <= 0.03928 { s / 12.92 } else { ((s + 0.055) / 1.055).powf(2.4) }
    };
    0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

/// Computes WCAG 2.x contrast ratio (`1.0..=21.0`).
pub fn contrast_ratio(fg: [u8; 3], bg: [u8; 3]) -> f64 {
    let l1 = relative_luminance(fg[0], fg[1], fg[2]);
    let l2 = relative_luminance(bg[0], bg[1], bg[2]);
    let (hi, lo) = if l1 >= l2 { (l1, l2) } else { (l2, l1) };
    (hi + 0.05) / (lo + 0.05)
}

/// Checks core agent-turn lint rules (contrast, zero-size, min type size, unreviewed turn).
pub fn check_agent_turn_rules(
    is_agent: bool,
    rendered_since_edit: bool,
    min_font_size: Option<f64>,
    text_contrast: Option<([u8; 3], [u8; 3])>,
) -> Vec<LintIssue> {
    if !is_agent {
        return Vec::new();
    }
    let mut out = Vec::new();
    if !rendered_since_edit {
        out.push(LintIssue {
            code: "R153-unreviewed-turn".into(),
            group: RuleGroup::Process,
            tier: RuleTier::Hard,
            node_id: None,
            message: "Agent must render a preview after editing before finishing its turn.".into(),
        });
    }
    if let Some(fs) = min_font_size {
        if fs < 11.0 {
            out.push(LintIssue {
                code: "R012-type-min-size".into(),
                group: RuleGroup::Typography,
                tier: RuleTier::Hard,
                node_id: None,
                message: format!("Font size {fs:.1}px is below 11px minimum."),
            });
        }
    }
    if let Some((fg, bg)) = text_contrast {
        let cr = contrast_ratio(fg, bg);
        if cr < 4.5 {
            out.push(LintIssue {
                code: "R001-text-contrast-unreadable".into(),
                group: RuleGroup::Accessibility,
                tier: RuleTier::Hard,
                node_id: None,
                message: format!("Contrast ratio {cr:.2}:1 is below WCAG AA 4.5:1."),
            });
        }
    }
    out
}

/// Checks AI-slop / layout / surface / structure / genre rules on a node snapshot (agent-only).
pub fn check_extended_agent_rules(
    is_agent: bool,
    width: f64,
    height: f64,
    uses_token: bool,
    has_neon_glow: bool,
    has_purple_gradient: bool,
    override_count: usize,
    max_overrides: usize,
) -> Vec<LintIssue> {
    if !is_agent {
        return Vec::new();
    }
    let mut out = Vec::new();
    if width <= 0.0 || height <= 0.0 {
        out.push(LintIssue {
            code: "R048-zero-size".into(),
            group: RuleGroup::Layout,
            tier: RuleTier::Hard,
            node_id: None,
            message: "Layer has zero or negative width/height.".into(),
        });
    }
    if !uses_token {
        out.push(LintIssue {
            code: "R100-off-token".into(),
            group: RuleGroup::Structure,
            tier: RuleTier::Justifiable,
            node_id: None,
            message: "Value should bind to a Variables token (Primitives -> Semantic).".into(),
        });
    }
    if has_neon_glow {
        out.push(LintIssue {
            code: "R079-shadow-neon-glow".into(),
            group: RuleGroup::Surface,
            tier: RuleTier::Justifiable,
            node_id: None,
            message: "Avoid saturated neon drop-shadow glows on UI chrome.".into(),
        });
    }
    if has_purple_gradient {
        out.push(LintIssue {
            code: "R111-ai-purple-gradient".into(),
            group: RuleGroup::AiSlop,
            tier: RuleTier::Advisory,
            node_id: None,
            message: "Avoid generic AI purple-to-indigo gradient fills.".into(),
        });
    }
    if override_count > max_overrides {
        out.push(LintIssue {
            code: "R154-override-budget-exceeded".into(),
            group: RuleGroup::Process,
            tier: RuleTier::Hard,
            node_id: None,
            message: format!("Rule overrides ({override_count}) exceed budget ({max_overrides})."),
        });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lint_never_gates_humans_and_flags_agent_violations() {
        assert!(check_agent_turn_rules(false, false, Some(8.0), Some(([128, 128, 128], [130, 130, 130]))).is_empty());
        let issues = check_agent_turn_rules(true, false, Some(9.0), Some(([128, 128, 128], [140, 140, 140])));
        assert_eq!(issues.len(), 3);
        assert!(contrast_ratio([0, 0, 0], [255, 255, 255]) > 20.9);
        assert!(check_extended_agent_rules(false, 0.0, 0.0, false, true, true, 5, 2).is_empty());
        assert_eq!(check_extended_agent_rules(true, 0.0, 10.0, false, true, true, 5, 2).len(), 5);
    }
}
