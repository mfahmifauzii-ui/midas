// Client-side multiplayer bridge for presence, remote cursors, Follow/Spotlight, CRDT op relay, and `#drop=` links.

export function encodeDropHash(token) {
    return `#drop=${encodeURIComponent(String(token))}`;
}

export function decodeDropHash(hash) {
    const m = /^#drop=([^&]+)/.exec(String(hash || ''));
    return m ? decodeURIComponent(m[1]) : null;
}

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderRemoteCursorsHtml(peers = [], currentPageId = null, selfPeerId = null) {
    return peers
        .filter(p => p && p.peerId !== selfPeerId && (!currentPageId || p.pageId === currentPageId))
        .map(p => {
            const x = Number(p.cursorX || 0).toFixed(1);
            const y = Number(p.cursorY || 0).toFixed(1);
            const color = esc(p.color || '#1d4ed8');
            const badge = p.spotlight ? ' · Presenting' : p.isAgent ? ' · Agent' : '';
            return `<div class="remote-cursor" data-peer-id="${esc(p.peerId)}" style="transform:translate(${x}px,${y}px);--peer-color:${color}">` +
                `<span class="remote-cursor-dot" style="background:${color}"></span>` +
                `<span class="remote-cursor-name" style="background:${color}">${esc(p.name)}${badge}</span>` +
                `</div>`;
        })
        .join('');
}

export class MultiplayerClient {
    /**
     * @param {{ url: string, roomId: string, peerId: string, name: string, pageId: string, createSocket?: (url: string) => any }} opts
     */
    constructor(opts) {
        this.url = opts.url;
        this.roomId = opts.roomId;
        this.peerId = opts.peerId;
        this.name = opts.name;
        this.pageId = opts.pageId;
        this.createSocket = opts.createSocket || (u => new WebSocket(u));
        this.socket = null;
        this.peers = new Map();
        this.lastSeq = 0;
        this.listeners = new Set();
    }

    onChange(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    connect() {
        if (this.socket) return this.socket;
        const ws = this.createSocket(this.url);
        this.socket = ws;
        ws.addEventListener?.('open', () => {
            this.send({ type: 'join', roomId: this.roomId, peerId: this.peerId, name: this.name, pageId: this.pageId, afterSeq: this.lastSeq });
        });
        ws.addEventListener?.('message', ev => {
            try { this.handleMessage(JSON.parse(String(ev.data))); } catch { /* ignore malformed frame */ }
        });
        return ws;
    }

    handleMessage(msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'presence' && Array.isArray(msg.peers)) {
            this.peers.clear();
            for (const p of msg.peers) this.peers.set(p.peerId, p);
            this._emit({ type: 'presence', peers: [...this.peers.values()] });
        } else if (msg.type === 'cursor' && msg.peerId) {
            const cur = this.peers.get(msg.peerId) || { peerId: msg.peerId, name: msg.name || msg.peerId };
            cur.cursorX = msg.x;
            cur.cursorY = msg.y;
            if (msg.pageId) cur.pageId = msg.pageId;
            this.peers.set(msg.peerId, cur);
            this._emit({ type: 'cursor', peer: cur });
        } else if (msg.type === 'op') {
            if (typeof msg.seq === 'number' && msg.seq > this.lastSeq) this.lastSeq = msg.seq;
            this._emit(msg);
        }
    }

    sendCursor(x, y, pageId = this.pageId) {
        this.pageId = pageId;
        this.send({ type: 'cursor', roomId: this.roomId, peerId: this.peerId, x, y, pageId });
    }

    follow(targetPeerId) {
        this.send({ type: 'follow', roomId: this.roomId, peerId: this.peerId, targetPeerId });
    }

    spotlight(active) {
        this.send({ type: 'spotlight', roomId: this.roomId, peerId: this.peerId, active: !!active });
    }

    sendOp(pageId, payload) {
        this.send({ type: 'op', roomId: this.roomId, peerId: this.peerId, pageId, payload });
    }

    send(obj) {
        if (this.socket && (this.socket.readyState === undefined || this.socket.readyState === 1)) {
            this.socket.send(JSON.stringify(obj));
        }
    }

    disconnect() {
        if (this.socket) {
            try { this.socket.close?.(); } catch { /* ignore */ }
            this.socket = null;
        }
    }

    _emit(ev) {
        for (const fn of this.listeners) fn(ev);
    }
}
