import { and, eq, isNull } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { db } from '../db/index.js';
import { designFiles, libraries } from '../db/schema.js';
import { canSeeFile, userFromToken } from '../lib/auth.js';
import { variablesJson, type LibrarySnapshot } from '../lib/library.js';
import { packageNameOf, untarFile } from '../lib/package.js';
import { getObject } from '../lib/s3.js';
import { latestVersion, libraryOf, packageOf, versionFor } from './libraries.js';

type Query = { Params: { id: string }; Querystring: { seq?: string } };

/**
 * The published design system for another program to read (Modula builds its CMS modules from it): the libraries, and per version the
 * components with their props, the tokens and the stylesheets. Read only, `Authorization: Bearer mdt_…`; the token sees what its user
 * sees. No CORS: the token stays on the caller's server.
 */
export async function designSystemRoutes(app: FastifyInstance) {
    app.addHook('preHandler', async (req, reply) => {
        const user = await userFromToken(req.headers.authorization);
        if (!user)
            return reply.code(401).header('www-authenticate', 'Bearer realm="midas"').send({ error: 'unauthorized', message: 'Send an API token: Authorization: Bearer mdt_…' });
        req.user = user;
    });
    const registry = (req: FastifyRequest) => `${req.protocol}://${req.host}/api/registry/`;
    const found = async (req: FastifyRequest<Query>, reply: FastifyReply) => {
        const l = await libraryOf(req, req.params.id);
        const v = l && await versionFor(l.id, req.query.seq);
        if (l && v)
            return { l, v };
        reply.code(404).send({ error: 'not_found' });
        return null;
    };

    app.get('/api/design-system/libraries', async req => {
        const rows = await db.select({ l: libraries, file: designFiles })
            .from(libraries).innerJoin(designFiles, eq(designFiles.id, libraries.id))
            .where(and(eq(libraries.workspaceId, req.user!.workspaceId), isNull(designFiles.deletedAt), isNull(designFiles.trashedAt)));
        const out = [];
        for (const { l, file } of rows) {
            const v = canSeeFile(req.user!, file) && await latestVersion(l.id);
            if (v)
                out.push({ id: l.id, name: l.name, packageName: packageNameOf(l.name), seq: v.seq, publishedAt: v.publishedAt.getTime() });
        }
        return { libraries: out };
    });

    app.get<Query>('/api/design-system/libraries/:id', async (req, reply) => {
        const at = await found(req, reply);
        if (!at)
            return reply;
        const { info } = await packageOf(at.l, at.v);
        return {
            library: { id: at.l.id, name: at.l.name, seq: at.v.seq, publishedAt: at.v.publishedAt.getTime() },
            package: { name: info.packageName, version: info.version, registry: registry(req) },
            components: info.components.filter(c => !c.internal).map(c => ({ name: c.exportName, group: c.group, description: c.doc?.description, props: c.props, examples: c.examples ?? [] })),
            icons: info.icons,
        };
    });

    app.get<Query>('/api/design-system/libraries/:id/tokens', async (req, reply) => {
        const at = await found(req, reply);
        if (!at)
            return reply;
        return variablesJson(JSON.parse(String(await getObject(at.v.snapshotKey))) as LibrarySnapshot);
    });

    for (const file of ['styles.css', 'tokens.css'])
        app.get<Query>(`/api/design-system/libraries/:id/${file}`, async (req, reply) => {
            const at = await found(req, reply);
            if (!at)
                return reply;
            const css = untarFile((await packageOf(at.l, at.v)).tgz, `dist/${file}`);
            if (!css)
                return reply.code(404).send({ error: 'not_found' });
            return reply.header('content-type', 'text/css; charset=utf-8').send(css);
        });
}
