// Spike only: Hocuspocus on the same HTTP server as a Fastify app, with a role per cookie and file.
import Fastify from 'fastify';
import { WebSocketServer } from 'ws';
import { Hocuspocus } from '@hocuspocus/server';
import * as Y from 'yjs';

export async function startServer({ roleOf, store }) {
    const hocuspocus = new Hocuspocus({
        quiet: true,
        debounce: 50,
        async onAuthenticate({ requestHeaders, documentName, connectionConfig }) {
            const role = roleOf(requestHeaders.get('cookie'), documentName);
            if (!role) throw new Error('no access');
            connectionConfig.readOnly = role === 'viewer';
        },
        async onLoadDocument({ document, documentName }) {
            if (store.has(documentName)) Y.applyUpdate(document, store.get(documentName));
        },
        async onStoreDocument({ document, documentName }) {
            store.set(documentName, Y.encodeStateAsUpdate(document));
        },
    });
    const app = Fastify(), sockets = new WebSocketServer({ noServer: true });
    app.server.on('upgrade', (req, socket, head) => sockets.handleUpgrade(req, socket, head, ws => {
        const connection = hocuspocus.handleConnection(ws, new Request(`http://${req.headers.host}${req.url}`, { headers: req.headers }));
        ws.on('message', data => connection.handleMessage(new Uint8Array(data)));
        ws.on('close', (code, reason) => connection.handleClose({ code, reason: String(reason) }));
    }));
    await app.listen({ port: 0, host: '127.0.0.1' });
    return {
        url: `ws://127.0.0.1:${app.server.address().port}`,
        async close() {
            hocuspocus.flushPendingStores();
            sockets.clients.forEach(ws => ws.terminate());
            await app.close();
        },
    };
}
