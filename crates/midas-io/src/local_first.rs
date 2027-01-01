//! Local-first offline `.midas` snapshots and deterministic LWW CRDT merge engine.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

/// Deterministic FNV-1a 64-bit checksum for offline integrity verification.
pub fn fnv1a_hex(data: &[u8]) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for &b in data {
        hash ^= b as u64;
        hash = hash.wrapping_mul(0x0100_0000_01b3);
    }
    format!("{hash:016x}")
}

/// Self-contained offline `.midas` envelope usable with zero server connection.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OfflineSnapshot {
    pub doc_id: String,
    pub version: u64,
    pub checksum: String,
    pub updated_at_ms: u64,
    pub dirty: bool,
    pub vector_clock: BTreeMap<String, u64>,
    pub document_json: String,
}

impl OfflineSnapshot {
    pub fn create(
        doc_id: impl Into<String>,
        version: u64,
        document_json: impl Into<String>,
        replica_id: &str,
        now_ms: u64,
    ) -> Self {
        let json = document_json.into();
        let checksum = fnv1a_hex(json.as_bytes());
        let mut vc = BTreeMap::new();
        vc.insert(replica_id.to_string(), version);
        Self {
            doc_id: doc_id.into(),
            version,
            checksum,
            updated_at_ms: now_ms,
            dirty: true,
            vector_clock: vc,
            document_json: json,
        }
    }

    pub fn verify(&self) -> bool {
        fnv1a_hex(self.document_json.as_bytes()) == self.checksum
    }
}

/// A single Last-Writer-Wins (LWW) CRDT mutation on a `(node_id, field)` register.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CrdtOp {
    pub node_id: String,
    pub field: String,
    pub value: Value,
    pub timestamp: u64,
    pub replica_id: String,
}

impl CrdtOp {
    fn key(&self) -> String {
        format!("{}\x1f{}", self.node_id, self.field)
    }

    /// Strict total order: higher Lamport timestamp wins; ties break deterministically by replica_id.
    fn dominates(&self, other: &CrdtOp) -> bool {
        (self.timestamp, self.replica_id.as_str()) > (other.timestamp, other.replica_id.as_str())
    }
}

/// Commutative, associative, and idempotent LWW-Map CRDT state for realtime collaboration.
#[derive(Debug, Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CrdtState {
    pub replica_id: String,
    pub clock: u64,
    pub registers: BTreeMap<String, CrdtOp>,
}

impl CrdtState {
    pub fn new(replica_id: impl Into<String>) -> Self {
        Self {
            replica_id: replica_id.into(),
            clock: 0,
            registers: BTreeMap::new(),
        }
    }

    /// Creates and applies a local mutation, advancing the Lamport clock.
    pub fn set(&mut self, node_id: impl Into<String>, field: impl Into<String>, value: Value) -> CrdtOp {
        self.clock += 1;
        let op = CrdtOp {
            node_id: node_id.into(),
            field: field.into(),
            value,
            timestamp: self.clock,
            replica_id: self.replica_id.clone(),
        };
        self.apply(op.clone());
        op
    }

    /// Applies a remote or local op idempotently.
    pub fn apply(&mut self, op: CrdtOp) -> bool {
        self.clock = self.clock.max(op.timestamp);
        let key = op.key();
        match self.registers.get(&key) {
            Some(existing) if !op.dominates(existing) => false,
            _ => {
                self.registers.insert(key, op);
                true
            }
        }
    }

    /// Merges another replica's full CRDT state (commutative + idempotent).
    pub fn merge(&mut self, other: &CrdtState) -> usize {
        let mut applied = 0usize;
        for op in other.registers.values() {
            if self.apply(op.clone()) {
                applied += 1;
            }
        }
        applied
    }

    /// Materializes merged state as `{ nodeId: { field: value } }`.
    pub fn materialize(&self) -> BTreeMap<String, BTreeMap<String, Value>> {
        let mut out: BTreeMap<String, BTreeMap<String, Value>> = BTreeMap::new();
        for op in self.registers.values() {
            out.entry(op.node_id.clone())
                .or_default()
                .insert(op.field.clone(), op.value.clone());
        }
        out
    }
}
