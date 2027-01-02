// Real-time multiplayer room manager (presence, cursors, Follow/Spotlight, per-page op relay, one-time encrypted Drop).
// Mirrors the WCAG-AA peer palette and 15s stale timeout from crates/midas-io/src/collab.rs.

export const PEER_STALE_MS = 15_000;
export const MAX_ROOM_PEERS = 64;
export const MAX_OP_LOG = 512;

export const PEER_COLORS = [
    '#1d4ed8', '#0f766e', '#6d28d9', '#b45309',
    '#15803d', '#0369a1', '#a21caf', '#4338ca',
];

export function peerColorFor(peerId: string): string {
    let h = 2166136261;
    for (let i = 0; i < peerId.length; i++) {
        h ^= peerId.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return PEER_COLORS[Math.abs(h) % PEER_COLORS.length];
}

export interface PeerState {
    peerId: string;
    name: string;
    color: string;
    isAgent: boolean;
    pageId: string;
    cursorX: number;
    cursorY: number;
    followPeerId: string | null;
    spotlight: boolean;
    lastSeenMs: number;
}

export interface RelayOp {
    seq: number;
    pageId: string;
    peerId: string;
    payload: unknown;
    atMs: number;
}

interface DropEntry {
    ciphertext: string;
    expiresAtMs: number;
}

interface RoomState {
    peers: Map<string, PeerState>;
    ops: RelayOp[];
    nextSeq: number;
}

export class RealtimeHub {
    private rooms = new Map<string, RoomState>();
    private drops = new Map<string, DropEntry>();

    private room(roomId: string): RoomState {
        let r = this.rooms.get(roomId);
        if (!r) {
            r = { peers: new Map(), ops: [], nextSeq: 1 };
            this.rooms.set(roomId, r);
        }
        return r;
    }

    join(
        roomId: string,
        peer: { peerId: string; name: string; pageId: string; isAgent?: boolean },
        nowMs = Date.now(),
    ): PeerState {
        const r = this.room(roomId);
        if (!r.peers.has(peer.peerId) && r.peers.size >= MAX_ROOM_PEERS) {
            throw new Error(`Room ${roomId} is full (max ${MAX_ROOM_PEERS} peers).`);
        }
        const entry: PeerState = {
            peerId: peer.peerId,
            name: peer.name,
            color: peerColorFor(peer.peerId),
            isAgent: !!peer.isAgent,
            pageId: peer.pageId,
            cursorX: 0,
            cursorY: 0,
            followPeerId: null,
            spotlight: false,
            lastSeenMs: nowMs,
        };
        r.peers.set(peer.peerId, entry);
        return entry;
    }

    leave(roomId: string, peerId: string): void {
        const r = this.rooms.get(roomId);
        if (!r) return;
        r.peers.delete(peerId);
        for (const p of r.peers.values()) {
            if (p.followPeerId === peerId) p.followPeerId = null;
        }
        if (r.peers.size === 0 && r.ops.length === 0) {
            this.rooms.delete(roomId);
        }
    }

    updateCursor(roomId: string, peerId: string, x: number, y: number, pageId?: string, nowMs = Date.now()): PeerState | null {
        const p = this.rooms.get(roomId)?.peers.get(peerId);
        if (!p) return null;
        p.cursorX = x;
        p.cursorY = y;
        if (pageId) p.pageId = pageId;
        p.lastSeenMs = nowMs;
        return p;
    }

    setFollow(roomId: string, followerId: string, targetId: string | null): PeerState | null {
        const r = this.rooms.get(roomId);
        const p = r?.peers.get(followerId);
        if (!r || !p) return null;
        p.followPeerId = targetId && r.peers.has(targetId) && targetId !== followerId ? targetId : null;
        return p;
    }

    setSpotlight(roomId: string, peerId: string, active: boolean): PeerState | null {
        const r = this.rooms.get(roomId);
        const p = r?.peers.get(peerId);
        if (!r || !p) return null;
        for (const other of r.peers.values()) {
            other.spotlight = active && other.peerId === peerId;
        }
        return p;
    }

    pushOp(roomId: string, pageId: string, peerId: string, payload: unknown, nowMs = Date.now()): RelayOp {
        const r = this.room(roomId);
        const op: RelayOp = { seq: r.nextSeq++, pageId, peerId, payload, atMs: nowMs };
        r.ops.push(op);
        if (r.ops.length > MAX_OP_LOG) r.ops.splice(0, r.ops.length - MAX_OP_LOG);
        const p = r.peers.get(peerId);
        if (p) p.lastSeenMs = nowMs;
        return op;
    }

    opsSince(roomId: string, afterSeq = 0, pageId?: string): RelayOp[] {
        const r = this.rooms.get(roomId);
        if (!r) return [];
        return r.ops.filter(o => o.seq > afterSeq && (!pageId || o.pageId === pageId));
    }

    peersOf(roomId: string): PeerState[] {
        const r = this.rooms.get(roomId);
        return r ? [...r.peers.values()] : [];
    }

    pruneStale(nowMs = Date.now()): number {
        let removed = 0;
        for (const [roomId, r] of this.rooms) {
            for (const [peerId, p] of r.peers) {
                if (nowMs - p.lastSeenMs > PEER_STALE_MS) {
                    r.peers.delete(peerId);
                    removed++;
                }
            }
            if (r.peers.size === 0 && r.ops.length === 0) this.rooms.delete(roomId);
        }
        for (const [tok, d] of this.drops) {
            if (nowMs > d.expiresAtMs) this.drops.delete(tok);
        }
        return removed;
    }

    createDrop(token: string, ciphertext: string, ttlMs = 10 * 60_000, nowMs = Date.now()): void {
        this.drops.set(token, { ciphertext, expiresAtMs: nowMs + ttlMs });
    }

    consumeDrop(token: string, nowMs = Date.now()): string | null {
        const entry = this.drops.get(token);
        if (!entry) return null;
        this.drops.delete(token); // one-time read
        return nowMs <= entry.expiresAtMs ? entry.ciphertext : null;
    }
}
