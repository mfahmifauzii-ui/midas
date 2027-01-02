import type { FastifyInstance } from 'fastify';
import { randomBytes } from 'node:crypto';
import { RealtimeHub } from '../lib/realtime.js';

export const realtimeHub = new RealtimeHub();

export async function realtimeRoutes(app: FastifyInstance) {
    // Presence snapshot & op catch-up (works over HTTP immediately and backs WebSocket upgrades).
    app.get('/api/rooms/:roomId/presence', async (req) => {
        const { roomId } = req.params as { roomId: string };
        realtimeHub.pruneStale();
        return { roomId, peers: realtimeHub.peersOf(roomId) };
    });

    app.get('/api/rooms/:roomId/ops', async (req) => {
        const { roomId } = req.params as { roomId: string };
        const q = (req.query || {}) as { after?: string; pageId?: string };
        const afterSeq = Number(q.after || 0);
        return { roomId, ops: realtimeHub.opsSince(roomId, Number.isFinite(afterSeq) ? afterSeq : 0, q.pageId) };
    });

    app.post('/api/rooms/:roomId/presence', async (req, reply) => {
        const { roomId } = req.params as { roomId: string };
        const body = (req.body || {}) as { peerId?: string; name?: string; pageId?: string; x?: number; y?: number; isAgent?: boolean };
        if (!body.peerId || !body.pageId) {
            return reply.code(400).send({ error: 'peerId and pageId are required' });
        }
        const existing = realtimeHub.updateCursor(roomId, body.peerId, Number(body.x || 0), Number(body.y || 0), body.pageId);
        const peer = existing || realtimeHub.join(roomId, { peerId: body.peerId, name: body.name || 'Peer', pageId: body.pageId, isAgent: body.isAgent });
        return { peer, peers: realtimeHub.peersOf(roomId) };
    });

    app.post('/api/rooms/:roomId/ops', async (req, reply) => {
        const { roomId } = req.params as { roomId: string };
        const body = (req.body || {}) as { peerId?: string; pageId?: string; payload?: unknown };
        if (!body.peerId || !body.pageId) {
            return reply.code(400).send({ error: 'peerId and pageId are required' });
        }
        const op = realtimeHub.pushOp(roomId, body.pageId, body.peerId, body.payload);
        return { op };
    });

    // One-time encrypted Drop (#drop=) endpoints. Server never decrypts ciphertext.
    app.post('/api/drop', async (req, reply) => {
        const body = (req.body || {}) as { ciphertext?: string; ttlMs?: number };
        if (!body.ciphertext || typeof body.ciphertext !== 'string') {
            return reply.code(400).send({ error: 'ciphertext is required' });
        }
        const token = randomBytes(16).toString('base64url');
        const ttlMs = Math.min(24 * 60 * 60_000, Math.max(60_000, Number(body.ttlMs || 10 * 60_000)));
        realtimeHub.createDrop(token, body.ciphertext, ttlMs);
        return { token, hash: `#drop=${token}`, expiresInMs: ttlMs };
    });

    app.get('/api/drop/:token', async (req, reply) => {
        const { token } = req.params as { token: string };
        const ciphertext = realtimeHub.consumeDrop(token);
        if (!ciphertext) {
            return reply.code(404).send({ error: 'Drop not found, expired, or already consumed.' });
        }
        return { ciphertext };
    });
}
