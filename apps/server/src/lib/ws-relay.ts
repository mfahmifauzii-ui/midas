// Zero-dependency RFC 6455 WebSocket upgrade relay attached to Fastify's raw Node HTTP server.
// Handles /ws upgrades and routes JSON frames (join, cursor, follow, spotlight, op) through RealtimeHub.
import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { Server } from 'node:http';
import type { RealtimeHub } from './realtime.js';

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

export function computeAcceptKey(secWebSocketKey: string): string {
    return createHash('sha1').update(secWebSocketKey + WS_MAGIC).digest('base64');
}

export function encodeWsTextFrame(text: string): Buffer {
    const payload = Buffer.from(text, 'utf8');
    const len = payload.length;
    if (len < 126) {
        const buf = Buffer.alloc(2 + len);
        buf[0] = 0x81; // FIN + text opcode
        buf[1] = len;
        payload.copy(buf, 2);
        return buf;
    }
    if (len < 65536) {
        const buf = Buffer.alloc(4 + len);
        buf[0] = 0x81;
        buf[1] = 126;
        buf.writeUInt16BE(len, 2);
        payload.copy(buf, 4);
        return buf;
    }
    const buf = Buffer.alloc(10 + len);
    buf[0] = 0x81;
    buf[1] = 127;
    buf.writeBigUInt64BE(BigInt(len), 2);
    payload.copy(buf, 10);
    return buf;
}

export function decodeWsTextFrame(chunk: Buffer): { opcode: number; text: string } | null {
    if (chunk.length < 2) return null;
    const opcode = chunk[0] & 0x0f;
    const masked = (chunk[1] & 0x80) !== 0;
    let len = chunk[1] & 0x7f;
    let offset = 2;
    if (len === 126) {
        if (chunk.length < 4) return null;
        len = chunk.readUInt16BE(2);
        offset = 4;
    } else if (len === 127) {
        if (chunk.length < 10) return null;
        len = Number(chunk.readBigUInt64BE(2));
        offset = 10;
    }
    const maskBytes = masked ? chunk.subarray(offset, offset + 4) : null;
    if (masked) offset += 4;
    if (chunk.length < offset + len) return null;
    const data = Buffer.from(chunk.subarray(offset, offset + len));
    if (maskBytes) {
        for (let i = 0; i < data.length; i++) data[i] ^= maskBytes[i & 3];
    }
    return { opcode, text: data.toString('utf8') };
}

interface ClientConn {
    socket: Duplex;
    roomId: string | null;
    peerId: string | null;
}

export function attachWebSocketRelay(server: Server, hub: RealtimeHub): void {
    const clients = new Set<ClientConn>();

    const broadcast = (roomId: string, payload: unknown, except?: Duplex) => {
        const frame = encodeWsTextFrame(JSON.stringify(payload));
        for (const c of clients) {
            if (c.roomId === roomId && c.socket !== except && !c.socket.destroyed) {
                c.socket.write(frame);
            }
        }
    };

    server.on('upgrade', (req: IncomingMessage, socket: Duplex) => {
        const url = (req.url || '/').split('?')[0];
        if (url !== '/ws') {
            socket.destroy();
            return;
        }
        const key = req.headers['sec-websocket-key'];
        if (typeof key !== 'string' || !key) {
            socket.destroy();
            return;
        }
        const accept = computeAcceptKey(key);
        socket.write(
            'HTTP/1.1 101 Switching Protocols\r\n' +
            'Upgrade: websocket\r\n' +
            'Connection: Upgrade\r\n' +
            `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
        );

        const conn: ClientConn = { socket, roomId: null, peerId: null };
        clients.add(conn);

        socket.on('data', (chunk: Buffer) => {
            const decoded = decodeWsTextFrame(chunk);
            if (!decoded) return;
            if (decoded.opcode === 0x08) {
                socket.end();
                return;
            }
            if (decoded.opcode !== 0x01) return;
            try {
                const msg = JSON.parse(decoded.text) as Record<string, any>;
                const roomId = String(msg.roomId || conn.roomId || '');
                const peerId = String(msg.peerId || conn.peerId || '');
                if (!roomId || !peerId) return;

                if (msg.type === 'join') {
                    conn.roomId = roomId;
                    conn.peerId = peerId;
                    hub.join(roomId, {
                        peerId,
                        name: String(msg.name || 'Peer'),
                        pageId: String(msg.pageId || 'page-1'),
                        isAgent: !!msg.isAgent,
                    });
                    broadcast(roomId, { type: 'presence', peers: hub.peersOf(roomId) });
                    const afterSeq = Number(msg.afterSeq || 0);
                    for (const op of hub.opsSince(roomId, afterSeq)) {
                        socket.write(encodeWsTextFrame(JSON.stringify({ type: 'op', ...op })));
                    }
                } else if (msg.type === 'cursor') {
                    const p = hub.updateCursor(roomId, peerId, Number(msg.x || 0), Number(msg.y || 0), msg.pageId);
                    if (p) broadcast(roomId, { type: 'cursor', peerId, name: p.name, x: p.cursorX, y: p.cursorY, pageId: p.pageId }, socket);
                } else if (msg.type === 'follow') {
                    hub.setFollow(roomId, peerId, msg.targetPeerId || null);
                    broadcast(roomId, { type: 'presence', peers: hub.peersOf(roomId) });
                } else if (msg.type === 'spotlight') {
                    hub.setSpotlight(roomId, peerId, !!msg.active);
                    broadcast(roomId, { type: 'presence', peers: hub.peersOf(roomId) });
                } else if (msg.type === 'op') {
                    const op = hub.pushOp(roomId, String(msg.pageId || 'page-1'), peerId, msg.payload);
                    broadcast(roomId, { type: 'op', ...op }, socket);
                }
            } catch { /* ignore invalid JSON frame */ }
        });

        const cleanup = () => {
            clients.delete(conn);
            if (conn.roomId && conn.peerId) {
                hub.leave(conn.roomId, conn.peerId);
                broadcast(conn.roomId, { type: 'presence', peers: hub.peersOf(conn.roomId) });
            }
        };
        socket.on('close', cleanup);
        socket.on('error', cleanup);
    });
}
