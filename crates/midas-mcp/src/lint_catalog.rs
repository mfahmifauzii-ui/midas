//! Complete 160-rule Agent-Only Design Lint Catalog (`R001`–`R160`, Fase 7).
//! Mirrors Bleed's 9 rule groups & 3 tiers (Hard, Justifiable, Advisory).
//! Never gates human designers; only evaluates AI agent turns when enabled.
use crate::lint::{RuleGroup, RuleTier};
use serde::Serialize;

#[derive(Debug, Clone, Copy, Serialize)]
pub struct RuleSpec {
    pub id: &'static str,
    pub slug: &'static str,
    pub group: RuleGroup,
    pub tier: RuleTier,
}

/// Returns the complete 160-rule catalog (`R001`..`R160`).
pub fn full_rule_catalog() -> Vec<RuleSpec> {
    use RuleGroup::*;
    use RuleTier::*;
    vec![
        // Accessibility (11: R001–R011)
        RuleSpec { id: "R001", slug: "text-contrast-unreadable", group: Accessibility, tier: Hard },
        RuleSpec { id: "R002", slug: "text-contrast-hybrid", group: Accessibility, tier: Hard },
        RuleSpec { id: "R003", slug: "text-over-dynamic-bg", group: Accessibility, tier: Hard },
        RuleSpec { id: "R004", slug: "non-text-contrast", group: Accessibility, tier: Hard },
        RuleSpec { id: "R005", slug: "cvd-status-collision", group: Accessibility, tier: Hard },
        RuleSpec { id: "R006", slug: "target-size-min", group: Accessibility, tier: Justifiable },
        RuleSpec { id: "R007", slug: "target-size-platform", group: Accessibility, tier: Justifiable },
        RuleSpec { id: "R008", slug: "text-spacing-resilience", group: Accessibility, tier: Justifiable },
        RuleSpec { id: "R009", slug: "reflow-320", group: Accessibility, tier: Justifiable },
        RuleSpec { id: "R010", slug: "image-alt", group: Accessibility, tier: Justifiable },
        RuleSpec { id: "R011", slug: "reading-layer-order", group: Accessibility, tier: Advisory },
        // Typography (23: R012–R034)
        RuleSpec { id: "R012", slug: "type-min-size", group: Typography, tier: Hard },
        RuleSpec { id: "R013", slug: "type-leading-collision", group: Typography, tier: Hard },
        RuleSpec { id: "R014", slug: "type-leading-curve", group: Typography, tier: Justifiable },
        RuleSpec { id: "R015", slug: "type-dynamic-tracking", group: Typography, tier: Justifiable },
        RuleSpec { id: "R016", slug: "type-line-measure", group: Typography, tier: Justifiable },
        RuleSpec { id: "R017", slug: "type-scale-ratio", group: Typography, tier: Advisory },
        RuleSpec { id: "R018", slug: "type-variety-budget", group: Typography, tier: Justifiable },
        RuleSpec { id: "R019", slug: "type-weight-jump", group: Typography, tier: Justifiable },
        RuleSpec { id: "R020", slug: "type-all-caps-tracking", group: Typography, tier: Justifiable },
        RuleSpec { id: "R021", slug: "type-tabular-nums", group: Typography, tier: Justifiable },
        RuleSpec { id: "R022", slug: "type-orphan-widow", group: Typography, tier: Advisory },
        RuleSpec { id: "R023", slug: "type-rag-balance", group: Typography, tier: Advisory },
        RuleSpec { id: "R024", slug: "type-justified-rivers", group: Typography, tier: Justifiable },
        RuleSpec { id: "R025", slug: "type-micro-contrast", group: Typography, tier: Justifiable },
        RuleSpec { id: "R026", slug: "type-baseline-snap", group: Typography, tier: Advisory },
        RuleSpec { id: "R027", slug: "type-truncation-risk", group: Typography, tier: Justifiable },
        RuleSpec { id: "R028", slug: "font-missing-or-unloaded", group: Typography, tier: Hard },
        RuleSpec { id: "R029", slug: "font-script-coverage", group: Typography, tier: Hard },
        RuleSpec { id: "R030", slug: "font-fallback-mismatch", group: Typography, tier: Justifiable },
        RuleSpec { id: "R031", slug: "font-pairing-clash", group: Typography, tier: Justifiable },
        RuleSpec { id: "R032", slug: "font-overused-default", group: Typography, tier: Advisory },
        RuleSpec { id: "R033", slug: "font-license-restriction", group: Typography, tier: Justifiable },
        RuleSpec { id: "R034", slug: "font-faux-bold-italic", group: Typography, tier: Advisory },
        // Color (13: R035–R047)
        RuleSpec { id: "R035", slug: "accent-chroma-budget", group: Color, tier: Justifiable },
        RuleSpec { id: "R036", slug: "hue-cluster-sprawl", group: Color, tier: Justifiable },
        RuleSpec { id: "R037", slug: "dark-elevation-inversion", group: Color, tier: Justifiable },
        RuleSpec { id: "R038", slug: "dark-halation-extreme", group: Color, tier: Justifiable },
        RuleSpec { id: "R039", slug: "pure-black-surface", group: Color, tier: Advisory },
        RuleSpec { id: "R040", slug: "pure-white-glare", group: Color, tier: Advisory },
        RuleSpec { id: "R041", slug: "mixed-neutral-temperature", group: Color, tier: Advisory },
        RuleSpec { id: "R042", slug: "alpha-mud-stacking", group: Color, tier: Advisory },
        RuleSpec { id: "R043", slug: "chromatic-vibration", group: Color, tier: Justifiable },
        RuleSpec { id: "R044", slug: "gradient-muddy-midpoint", group: Color, tier: Advisory },
        RuleSpec { id: "R045", slug: "token-ramp-monotonicity", group: Color, tier: Advisory },
        RuleSpec { id: "R046", slug: "status-hue-consistency", group: Color, tier: Advisory },
        RuleSpec { id: "R047", slug: "brand-danger-collision", group: Color, tier: Justifiable },
        // Layout (27: R048–R074)
        RuleSpec { id: "R048", slug: "zero-size", group: Layout, tier: Hard },
        RuleSpec { id: "R049", slug: "text-clip-or-collision", group: Layout, tier: Hard },
        RuleSpec { id: "R050", slug: "overflow", group: Layout, tier: Justifiable },
        RuleSpec { id: "R051", slug: "section-rhythm", group: Layout, tier: Advisory },
        RuleSpec { id: "R052", slug: "heading-proximity-ratio", group: Layout, tier: Justifiable },
        RuleSpec { id: "R053", slug: "group-tightness", group: Layout, tier: Advisory },
        RuleSpec { id: "R054", slug: "spacing-scale", group: Layout, tier: Justifiable },
        RuleSpec { id: "R055", slug: "padding-asymmetry", group: Layout, tier: Advisory },
        RuleSpec { id: "R056", slug: "sibling-gap-variance", group: Layout, tier: Justifiable },
        RuleSpec { id: "R057", slug: "whitespace-ratio", group: Layout, tier: Advisory },
        RuleSpec { id: "R058", slug: "bitmap-edge-density", group: Layout, tier: Advisory },
        RuleSpec { id: "R059", slug: "crowd-box-nesting", group: Layout, tier: Justifiable },
        RuleSpec { id: "R060", slug: "alignment-near-miss", group: Layout, tier: Justifiable },
        RuleSpec { id: "R061", slug: "grid-gutter-mismatch", group: Layout, tier: Advisory },
        RuleSpec { id: "R062", slug: "optical-center-drift", group: Layout, tier: Advisory },
        RuleSpec { id: "R063", slug: "aspect-ratio-distortion", group: Layout, tier: Justifiable },
        RuleSpec { id: "R064", slug: "scroll-fold-hero-cut", group: Layout, tier: Advisory },
        RuleSpec { id: "R065", slug: "card-height-jagged", group: Layout, tier: Justifiable },
        RuleSpec { id: "R066", slug: "button-width-stretch", group: Layout, tier: Advisory },
        RuleSpec { id: "R067", slug: "concentric-radius", group: Layout, tier: Justifiable },
        RuleSpec { id: "R068", slug: "edge-tangent-kiss", group: Layout, tier: Justifiable },
        RuleSpec { id: "R069", slug: "z-order-occlusion", group: Layout, tier: Justifiable },
        RuleSpec { id: "R070", slug: "empty-container-frame", group: Layout, tier: Advisory },
        RuleSpec { id: "R071", slug: "oversized-modal-viewport", group: Layout, tier: Justifiable },
        RuleSpec { id: "R072", slug: "header-height-bloat", group: Layout, tier: Advisory },
        RuleSpec { id: "R073", slug: "competing-primary-cta", group: Layout, tier: Justifiable },
        RuleSpec { id: "R074", slug: "grid-orphan-items", group: Layout, tier: Advisory },
        // Surface (25: R075–R099)
        RuleSpec { id: "R075", slug: "shadow-light-angle", group: Surface, tier: Justifiable },
        RuleSpec { id: "R076", slug: "shadow-overhead-light", group: Surface, tier: Justifiable },
        RuleSpec { id: "R077", slug: "shadow-blur-softness", group: Surface, tier: Justifiable },
        RuleSpec { id: "R078", slug: "shadow-opacity-spread", group: Surface, tier: Justifiable },
        RuleSpec { id: "R079", slug: "shadow-neon-glow", group: Surface, tier: Justifiable },
        RuleSpec { id: "R080", slug: "shadow-dual-layer", group: Surface, tier: Advisory },
        RuleSpec { id: "R081", slug: "shadow-on-dark-mud", group: Surface, tier: Justifiable },
        RuleSpec { id: "R082", slug: "shadow-muddy-tint", group: Surface, tier: Justifiable },
        RuleSpec { id: "R083", slug: "border-heavy-weight", group: Surface, tier: Justifiable },
        RuleSpec { id: "R084", slug: "border-double-stack", group: Surface, tier: Justifiable },
        RuleSpec { id: "R085", slug: "border-low-contrast", group: Surface, tier: Advisory },
        RuleSpec { id: "R086", slug: "radius-family-mismatch", group: Surface, tier: Justifiable },
        RuleSpec { id: "R087", slug: "radius-pill-overuse", group: Surface, tier: Advisory },
        RuleSpec { id: "R088", slug: "blur-overdose", group: Surface, tier: Justifiable },
        RuleSpec { id: "R089", slug: "glass-unreadability", group: Surface, tier: Hard },
        RuleSpec { id: "R090", slug: "image-low-resolution", group: Surface, tier: Justifiable },
        RuleSpec { id: "R091", slug: "image-heavy-crop", group: Surface, tier: Advisory },
        RuleSpec { id: "R092", slug: "image-missing-scrim", group: Surface, tier: Justifiable },
        RuleSpec { id: "R093", slug: "icon-stroke-mismatch", group: Surface, tier: Justifiable },
        RuleSpec { id: "R094", slug: "icon-filled-outline-mix", group: Surface, tier: Advisory },
        RuleSpec { id: "R095", slug: "icon-pixel-blur", group: Surface, tier: Justifiable },
        RuleSpec { id: "R096", slug: "icon-oversized-badge", group: Surface, tier: Advisory },
        RuleSpec { id: "R097", slug: "divider-overuse", group: Surface, tier: Advisory },
        RuleSpec { id: "R098", slug: "noise-intensity-high", group: Surface, tier: Advisory },
        RuleSpec { id: "R099", slug: "gradient-banding-risk", group: Surface, tier: Justifiable },
        // Structure (14: R100–R110 + R158–R160)
        RuleSpec { id: "R100", slug: "off-token", group: Structure, tier: Justifiable },
        RuleSpec { id: "R101", slug: "near-token", group: Structure, tier: Advisory },
        RuleSpec { id: "R102", slug: "unused-var", group: Structure, tier: Advisory },
        RuleSpec { id: "R103", slug: "unlinked-duplicate-style", group: Structure, tier: Advisory },
        RuleSpec { id: "R104", slug: "repeated-subtree-component", group: Structure, tier: Advisory },
        RuleSpec { id: "R105", slug: "generic-layer-names", group: Structure, tier: Advisory },
        RuleSpec { id: "R106", slug: "freeform-should-autolayout", group: Structure, tier: Justifiable },
        RuleSpec { id: "R107", slug: "redundant-wrapper-frame", group: Structure, tier: Justifiable },
        RuleSpec { id: "R108", slug: "deep-nesting-depth", group: Structure, tier: Advisory },
        RuleSpec { id: "R109", slug: "detached-instance-drift", group: Structure, tier: Advisory },
        RuleSpec { id: "R110", slug: "hidden-dead-layers", group: Structure, tier: Advisory },
        // AI Slop (30: R111–R140)
        RuleSpec { id: "R111", slug: "ai-purple-gradient", group: AiSlop, tier: Hard },
        RuleSpec { id: "R112", slug: "dark-indigo-glow-orb", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R113", slug: "gradient-headline-text", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R114", slug: "rainbow-status-pills", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R115", slug: "aurora-blob-spam", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R116", slug: "eyebrow-pill-spam", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R117", slug: "icon-square-card-triad", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R118", slug: "kpi-stat-card-spam", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R119", slug: "emoji-ui-chrome", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R120", slug: "lorem-ipsum-leftover", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R121", slug: "generic-marketing-copy", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R122", slug: "bento-overuse", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R123", slug: "fake-avatar-initials-clones", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R124", slug: "symmetric-three-col-fatigue", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R125", slug: "sparkle-icon-cliche", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R126", slug: "floating-glass-card-pile", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R127", slug: "neon-cyan-border-box", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R128", slug: "excessive-pill-buttons", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R129", slug: "hollow-hero-dashboard", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R130", slug: "gradient-border-gimmick", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R131", slug: "unmotivated-3d-tilt", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R132", slug: "duplicate-stock-motif", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R133", slug: "oversized-watermark-bg", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R134", slug: "centered-everything-monotony", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R135", slug: "fake-trust-logo-strip", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R136", slug: "cookie-cutter-pricing-tier", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R137", slug: "badge-confetti", group: AiSlop, tier: Justifiable },
        RuleSpec { id: "R138", slug: "excessive-dot-grids", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R139", slug: "generic-testimonial-quote", group: AiSlop, tier: Advisory },
        RuleSpec { id: "R140", slug: "ai-robot-illustration-cliche", group: AiSlop, tier: Justifiable },
        // Genre (12: R141–R152)
        RuleSpec { id: "R141", slug: "mobile-safe-area", group: Genre, tier: Hard },
        RuleSpec { id: "R142", slug: "table-row-header-legibility", group: Genre, tier: Hard },
        RuleSpec { id: "R143", slug: "chart-series-palette", group: Genre, tier: Justifiable },
        RuleSpec { id: "R144", slug: "chart-data-ink-integrity", group: Genre, tier: Justifiable },
        RuleSpec { id: "R145", slug: "og-thumbnail-legibility", group: Genre, tier: Justifiable },
        RuleSpec { id: "R146", slug: "print-bleed-trim-dpi", group: Genre, tier: Hard },
        RuleSpec { id: "R147", slug: "poster-distance-hierarchy", group: Genre, tier: Justifiable },
        RuleSpec { id: "R148", slug: "icon-small-size-legibility", group: Genre, tier: Hard },
        RuleSpec { id: "R149", slug: "email-width-safe", group: Genre, tier: Advisory },
        RuleSpec { id: "R150", slug: "photo-crushed-midtones", group: Genre, tier: Justifiable },
        RuleSpec { id: "R151", slug: "photo-mask-halo", group: Genre, tier: Justifiable },
        RuleSpec { id: "R152", slug: "raster-dead-duplicate-layer", group: Genre, tier: Advisory },
        // Process (5: R153–R157)
        RuleSpec { id: "R153", slug: "unreviewed-turn", group: Process, tier: Hard },
        RuleSpec { id: "R154", slug: "override-budget-exceeded", group: Process, tier: Hard },
        RuleSpec { id: "R155", slug: "stale-override", group: Process, tier: Advisory },
        RuleSpec { id: "R156", slug: "unused-override", group: Process, tier: Justifiable },
        RuleSpec { id: "R157", slug: "genre-ambiguous", group: Process, tier: Advisory },
        // Vector construction (3: R158–R160)
        RuleSpec { id: "R158", slug: "vector-bg-coverup", group: Structure, tier: Justifiable },
        RuleSpec { id: "R159", slug: "vector-faceted-boolean", group: Structure, tier: Justifiable },
        RuleSpec { id: "R160", slug: "vector-mask-cutout-hack", group: Structure, tier: Justifiable },
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn catalog_contains_exact_160_unique_rules_matching_bleed() {
        let rules = full_rule_catalog();
        assert_eq!(rules.len(), 160);
        let ids: BTreeSet<&str> = rules.iter().map(|r| r.id).collect();
        assert_eq!(ids.len(), 160);
        assert_eq!(rules.iter().filter(|r| r.tier == RuleTier::Hard).count(), 19);
        assert_eq!(rules.iter().filter(|r| r.tier == RuleTier::Justifiable).count(), 81);
        assert_eq!(rules.iter().filter(|r| r.tier == RuleTier::Advisory).count(), 60);
    }
}
