import { test } from 'node:test';
import assert from 'node:assert';
import * as Y from 'yjs';
import WebSocket from 'ws';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { startServer } from './server.mjs';

const roleOf = (cookie, docName) => (docName !== 'file-1' ? null : { 'sid=ed': 'editor', 'sid=ed2': 'editor', 'sid=view': 'viewer' }[cookie] ?? null);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, what) => { for (let i = 0; i < 100; i++) { if (fn()) return; await wait(30); } assert.fail(`timed out: ${what}`); };

function client(url, cookie, name = 'file-1') {
    class WithCookie extends WebSocket { constructor(u) { super(u, { headers: { cookie } }); } }
    const document = new Y.Doc(), state = { synced: false, refused: false };
    const provider = new HocuspocusProvider({ url, name, document, token: 'session', WebSocketPolyfill: WithCookie, onSynced: () => { state.synced = true; }, onAuthenticationFailed: () => { state.refused = true; } });
    return { document, provider, state, map: document.getMap('meta') };
}

async function withServer(store, fn) {
    const server = await startServer({ roleOf, store }), clients = [];
    const join = async (cookie, name) => { const c = client(server.url, cookie, name); clients.push(c); await until(() => c.state.synced || c.state.refused, 'connect'); return c; };
    try { await fn(join, server); }
    finally { clients.forEach(c => c.provider.destroy()); await server.close(); }
}

test('editor change reaches the other client', () => withServer(new Map(), async (join) => {
    const a = await join('sid=ed'), b = await join('sid=ed2');
    a.map.set('name', 'hello');
    await until(() => b.map.get('name') === 'hello', 'b sees it');
}));

test('viewer receives but cannot write', () => withServer(new Map(), async (join) => {
    const a = await join('sid=ed'), v = await join('sid=view');
    a.map.set('name', 'from editor');
    await until(() => v.map.get('name') === 'from editor', 'viewer sees it');
    v.map.set('name', 'from viewer');
    await wait(500);
    assert.strictEqual(a.map.get('name'), 'from editor');
    const c = await join('sid=ed2');
    assert.strictEqual(c.map.get('name'), 'from editor');
}));

test('no access is refused', () => withServer(new Map(), async (join) => {
    const x = await join('sid=nobody'), y = await join('sid=ed', 'other-file');
    assert.deepStrictEqual([x.state.refused, y.state.refused], [true, true]);
}));

test('state survives a restart', async () => {
    const store = new Map();
    await withServer(store, async (join) => {
        (await join('sid=ed')).map.set('name', 'kept');
        await until(() => store.has('file-1'), 'stored');
        await wait(200);
    });
    await withServer(store, async (join) => assert.strictEqual((await join('sid=ed')).map.get('name'), 'kept'));
});
