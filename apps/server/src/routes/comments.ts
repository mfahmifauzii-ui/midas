import { and, asc, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { db } from '../db/index.js';
import { fileComments } from '../db/schema.js';
import { requireUser } from '../lib/auth.js';
import { findFile } from './files.js';

export async function commentRoutes(app: FastifyInstance) {
    app.addHook('preHandler', requireUser);

    // List comments on a file (optionally filtered by pageId & resolved).
    app.get<{ Params: { id: string }, Querystring: { pageId?: string, includeResolved?: string } }>('/api/files/:id/comments', async (req, reply) => {
        if (!(await findFile(req, req.params.id))) return reply.code(404).send({ error: 'Not found' });
        const conds = [eq(fileComments.fileId, req.params.id)];
        if (req.query.pageId) conds.push(eq(fileComments.pageId, req.query.pageId));
        if (req.query.includeResolved !== 'true') conds.push(eq(fileComments.resolved, false));
        const rows = await db.select().from(fileComments).where(and(...conds)).orderBy(asc(fileComments.num));
        return { comments: rows };
    });

    // Create a point pin or region-box comment anchored to a page (and optional node).
    app.post<{ Params: { id: string }, Body: { pageId: string, nodeId?: string | null, x?: number, y?: number, w?: number, h?: number, body: string, isAgent?: boolean } }>('/api/files/:id/comments', async (req, reply) => {
        if (!(await findFile(req, req.params.id))) return reply.code(404).send({ error: 'Not found' });
        const { pageId, nodeId = null, x = 0, y = 0, w = 0, h = 0, body, isAgent = false } = req.body ?? ({} as any);
        if (!pageId || typeof body !== 'string' || !body.trim()) {
            return reply.code(400).send({ error: 'bad_request', message: 'pageId and non-empty body are required.' });
        }
        const [{ maxNum }] = await db.select({ maxNum: sql<number>`coalesce(max(${fileComments.num}), 0)::int` })
            .from(fileComments).where(eq(fileComments.fileId, req.params.id));
        const [created] = await db.insert(fileComments).values({
            fileId: req.params.id,
            pageId,
            nodeId,
            x: Math.round(x),
            y: Math.round(y),
            w: Math.max(0, Math.round(w)),
            h: Math.max(0, Math.round(h)),
            num: (maxNum || 0) + 1,
            authorName: req.user!.name,
            authorId: req.user!.id,
            isAgent: Boolean(isAgent),
            body: body.trim(),
        }).returning();
        return reply.code(201).send({ comment: created });
    });

    // Append a reply to a comment thread.
    app.post<{ Params: { id: string, commentId: string }, Body: { body: string, isAgent?: boolean } }>('/api/files/:id/comments/:commentId/replies', async (req, reply) => {
        if (!(await findFile(req, req.params.id))) return reply.code(404).send({ error: 'Not found' });
        const body = req.body?.body?.trim();
        if (!body) return reply.code(400).send({ error: 'bad_request', message: 'Reply body is required.' });
        const [row] = await db.select().from(fileComments).where(and(eq(fileComments.id, req.params.commentId), eq(fileComments.fileId, req.params.id)));
        if (!row) return reply.code(404).send({ error: 'Not found' });
        const nextReplies = [...(row.replies ?? []), {
            id: randomUUID(),
            authorName: req.user!.name,
            isAgent: Boolean(req.body?.isAgent),
            body,
            createdAt: new Date().toISOString(),
        }];
        const [updated] = await db.update(fileComments).set({ replies: nextReplies }).where(eq(fileComments.id, row.id)).returning();
        return { comment: updated };
    });

    // Resolve or reopen a comment thread.
    app.patch<{ Params: { id: string, commentId: string }, Body: { resolved: boolean } }>('/api/files/:id/comments/:commentId', async (req, reply) => {
        if (!(await findFile(req, req.params.id))) return reply.code(404).send({ error: 'Not found' });
        if (typeof req.body?.resolved !== 'boolean') return reply.code(400).send({ error: 'bad_request', message: 'resolved boolean is required.' });
        const [updated] = await db.update(fileComments)
            .set({ resolved: req.body.resolved })
            .where(and(eq(fileComments.id, req.params.commentId), eq(fileComments.fileId, req.params.id)))
            .returning();
        if (!updated) return reply.code(404).send({ error: 'Not found' });
        return { comment: updated };
    });

    // Delete a comment thread.
    app.delete<{ Params: { id: string, commentId: string } }>('/api/files/:id/comments/:commentId', async (req, reply) => {
        if (!(await findFile(req, req.params.id))) return reply.code(404).send({ error: 'Not found' });
        const [deleted] = await db.delete(fileComments)
            .where(and(eq(fileComments.id, req.params.commentId), eq(fileComments.fileId, req.params.id)))
            .returning({ id: fileComments.id });
        if (!deleted) return reply.code(404).send({ error: 'Not found' });
        return { ok: true, id: deleted.id };
    });
}
