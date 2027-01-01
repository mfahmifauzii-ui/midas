//! Collaboration primitives (Fase 6 — mirrors Bleed's `pkg/crdt/presence.blood` & share links).
//! Uses Midas prefix `#s=mds1_` (never `#s=bdz1_`).
use serde::{Deserialize, Serialize};

pub const PEER_STALE_MS: u64 = 15_000;
pub const MAX_ROOM_PEERS: usize = 64;

/// 8-color WCAG-AA peer cursor palette (>= 4.5:1 with white text, avoiding selection red).
pub const PEER_COLORS: [&str; 8] = [
    "#1d4ed8", // Blue
    "#0f766e", // Teal
    "#6d28d9", // Violet
    "#b45309", // Amber-brown
    "#15803d", // Green
    "#0369a1", // Sky
    "#a21caf", // Magenta
    "#4338ca", // Indigo
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PeerPresence {
    pub peer_id: String,
    pub name: String,
    pub color: String,
    pub is_agent: bool,
    pub page_id: String,
    pub cursor_x: f32,
    pub cursor_y: f32,
    pub last_seen_ms: u64,
}

/// Assigns a deterministic WCAG-AA color from `PEER_COLORS` for a peer ID.
pub fn peer_color_for(peer_id: &str) -> &'static str {
    let mut h: u64 = 14695981039346656037;
    for b in peer_id.bytes() {
        h ^= u64::from(b);
        h = h.wrapping_mul(1099511628211);
    }
    PEER_COLORS[(h as usize) % PEER_COLORS.len()]
}

/// Removes peers that have not reported presence within `PEER_STALE_MS`.
pub fn evict_stale_peers(peers: &mut Vec<PeerPresence>, now_ms: u64) {
    peers.retain(|p| now_ms.saturating_sub(p.last_seen_ms) <= PEER_STALE_MS);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn assigns_deterministic_colors_and_evicts_stale_peers() {
        let c1 = peer_color_for("alice");
        assert_eq!(c1, peer_color_for("alice"));
        assert!(PEER_COLORS.contains(&c1));

        let mut peers = vec![
            PeerPresence { peer_id: "a".into(), name: "A".into(), color: c1.into(), is_agent: false, page_id: "p1".into(), cursor_x: 0.0, cursor_y: 0.0, last_seen_ms: 1000 },
            PeerPresence { peer_id: "b".into(), name: "B".into(), color: c1.into(), is_agent: true, page_id: "p1".into(), cursor_x: 10.0, cursor_y: 20.0, last_seen_ms: 20_000 },
        ];
        evict_stale_peers(&mut peers, 25_000);
        assert_eq!(peers.len(), 1);
        assert_eq!(peers[0].peer_id, "b");
    }
}
