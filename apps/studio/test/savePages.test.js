import { test } from 'node:test';
import assert from 'node:assert/strict';

// The server as far as a save reaches it: the pages it holds and the page list the meta names.
const server = { files: new Set(), pages: new Set(), listed: [] };
let failAfter = Infinity;
globalThis.fetch = async (url, init) => {
    if (--failAfter < 0) throw new TypeError('the tab closed');
    const page = /\/pages\/([^/]+)$/.exec(url)?.[1], file = /\/files\/([^/]+)/.exec(url)?.[1];
    const json = { headers: { 'content-type': 'application/json' } };
    if (init.method === 'POST' && file === 'import') {
        const { id, data } = JSON.parse(init.body);
        server.files.add(id);
        server.listed = data.pages.map(p => p.id);
        data.pages.forEach(p => server.pages.add(p.id));
    } else if (init.method === 'PUT' && page) {
        if (!server.files.has(file)) return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, ...json });
        server.pages.add(page);
    } else if (init.method === 'PUT') {
        server.files.add(file);
        server.listed = JSON.parse(init.body).meta.pageMeta.map(p => p.id);
    }
    return new Response(JSON.stringify({ version: 1 }), { headers: { 'content-type': 'application/json' } });
};
const { projectStorage } = await import('../src/storage.js');

const page = id => ({ id, name: id, nodes: [], parentId: null });
const doc = ids => ({ name: 'f', pages: ids.map(page), assets: {}, variables: { collections: [], items: [] } });

test('a save cut off at any request never leaves the file naming a page the server does not hold', async () => {
    const before = doc(['a']), after = doc(['a', 'b', 'c']);
    for (let cut = 0; cut < 5; cut++) {
        const file = `f${cut}`;
        server.pages.clear();
        server.listed = [];
        failAfter = Infinity;
        await projectStorage.savePages(file, before, before.pages);
        failAfter = cut;
        await projectStorage.savePages(file, after, after.pages).catch(() => {});
        assert.deepEqual(server.listed.filter(id => !server.pages.has(id)), [], `cut after ${cut} requests`);
    }
});

test('the first save of a file the server does not hold stores the file and its pages', async () => {
    failAfter = Infinity;
    server.pages.clear();
    server.listed = [];
    await projectStorage.savePages('brand-new', doc(['a']), doc(['a']).pages);
    assert.ok(server.files.has('brand-new'));
    assert.deepEqual([...server.pages], ['a']);
});
