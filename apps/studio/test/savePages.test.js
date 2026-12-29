import { test } from 'node:test';
import assert from 'node:assert/strict';

// The server as far as a save reaches it: the pages it holds and the page list the meta names.
const server = { pages: new Set(), listed: [] };
let failAfter = Infinity;
globalThis.fetch = async (url, init) => {
    if (--failAfter < 0) throw new TypeError('the tab closed');
    const page = /\/pages\/([^/]+)$/.exec(url)?.[1];
    if (init.method === 'PUT' && page) server.pages.add(page);
    else if (init.method === 'PUT') server.listed = JSON.parse(init.body).meta.pageMeta.map(p => p.id);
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
