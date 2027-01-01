//! Browser tab memory, scratch disk & quota Limits/Guards evaluator (Fase 6).
//! Mirrors Bleed's `pkg/limits/limits.blood` escalating UI priority:
//! `SafetyLine` > `LimitBanner` > `MemoryPill` > `Ok`.
use serde::{Deserialize, Serialize};

pub const WASM32_CEILING_BYTES: u64 = 4 * 1024 * 1024 * 1024;
pub const BYTES_PER_NODE_ESTIMATE: u64 = 1800;
pub const SAVE_RESERVE_BYTES: u64 = 32 * 1024 * 1024;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum LimitEscalation {
    Ok,
    MemoryPill,
    LimitBanner,
    SafetyLine,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LimitsReport {
    pub escalation: LimitEscalation,
    pub estimated_bytes: u64,
    pub budget_bytes: u64,
    pub usage_ratio: f64,
    pub message: Option<String>,
}

/// Evaluates current document footprint against `budget_bytes` (with 32 MiB save reserve).
pub fn evaluate_limits(node_count: usize, raster_bytes: u64, budget_bytes: u64) -> LimitsReport {
    let est = (node_count as u64).saturating_mul(BYTES_PER_NODE_ESTIMATE).saturating_add(raster_bytes);
    let effective_budget = budget_bytes.saturating_sub(SAVE_RESERVE_BYTES).max(1);
    let ratio = (est as f64) / (effective_budget as f64);

    let (escalation, message) = if ratio >= 0.90 {
        (LimitEscalation::SafetyLine, Some("Memory critical — save .midas now to avoid tab crash.".into()))
    } else if ratio >= 0.72 {
        (LimitEscalation::LimitBanner, Some("High memory usage — consider desktop app or saving .midas.".into()))
    } else if ratio >= 0.45 {
        (LimitEscalation::MemoryPill, Some("Moderate memory usage.".into()))
    } else {
        (LimitEscalation::Ok, None)
    };
    LimitsReport { escalation, estimated_bytes: est, budget_bytes: effective_budget, usage_ratio: ratio, message }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escalates_memory_thresholds_in_priority_order() {
        let budget = 200 * 1024 * 1024;
        assert_eq!(evaluate_limits(100, 0, budget).escalation, LimitEscalation::Ok);
        assert_eq!(evaluate_limits(100, 90 * 1024 * 1024, budget).escalation, LimitEscalation::MemoryPill);
        assert_eq!(evaluate_limits(100, 130 * 1024 * 1024, budget).escalation, LimitEscalation::LimitBanner);
        assert_eq!(evaluate_limits(100, 160 * 1024 * 1024, budget).escalation, LimitEscalation::SafetyLine);
    }
}
