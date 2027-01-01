//! One-click undo grouping for AI agent turns (`agentTurn`).
//! Every mutation executed during a single AI turn shares one `agentTurn` label
//! and history transaction so the designer can roll back the entire turn in one click.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentTurnRecord {
    pub id: String,
    pub label: String,
    pub agent_name: String,
    pub summary: String,
    pub started_at_ms: u64,
    pub committed_at_ms: Option<u64>,
    pub tool_calls: Vec<String>,
    pub touched_layer_ids: Vec<String>,
}

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentTurnTracker {
    next_seq: u64,
    pub active: Option<AgentTurnRecord>,
    pub history: Vec<AgentTurnRecord>,
}

impl AgentTurnTracker {
    pub fn new() -> Self {
        Self::default()
    }

    /// Formats the canonical history transaction label used by Studio/DocumentHandle undo.
    pub fn tx_label(turn_id: &str, summary: &str) -> String {
        if summary.trim().is_empty() {
            format!("agentTurn:{turn_id}")
        } else {
            format!("agentTurn:{turn_id} — {}", summary.trim())
        }
    }

    pub fn is_agent_turn_label(label: &str) -> bool {
        label.starts_with("agentTurn:")
    }

    pub fn begin(&mut self, agent_name: &str, summary: &str, now_ms: u64) -> AgentTurnRecord {
        if let Some(existing) = &self.active {
            return existing.clone();
        }
        self.next_seq += 1;
        let id = format!("turn-{}", self.next_seq);
        let label = Self::tx_label(&id, summary);
        let rec = AgentTurnRecord {
            id,
            label,
            agent_name: agent_name.to_string(),
            summary: summary.to_string(),
            started_at_ms: now_ms,
            committed_at_ms: None,
            tool_calls: Vec::new(),
            touched_layer_ids: Vec::new(),
        };
        self.active = Some(rec.clone());
        rec
    }

    pub fn record_call(&mut self, tool_name: &str, layer_id: Option<&str>) {
        if let Some(active) = &mut self.active {
            active.tool_calls.push(tool_name.to_string());
            if let Some(lid) = layer_id {
                if !active.touched_layer_ids.iter().any(|x| x == lid) {
                    active.touched_layer_ids.push(lid.to_string());
                }
            }
        }
    }

    pub fn commit(&mut self, now_ms: u64) -> Option<AgentTurnRecord> {
        let mut rec = self.active.take()?;
        rec.committed_at_ms = Some(now_ms);
        self.history.push(rec.clone());
        Some(rec)
    }

    pub fn cancel(&mut self) -> Option<AgentTurnRecord> {
        self.active.take()
    }

    pub fn last_committed(&self) -> Option<&AgentTurnRecord> {
        self.history.last()
    }

    pub fn pop_last_committed(&mut self) -> Option<AgentTurnRecord> {
        self.history.pop()
    }
}
