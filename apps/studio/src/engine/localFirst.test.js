import test from 'node:test';
import assert from 'node:assert/strict';
import { ScratchTilePager, tileKey } from './opfsScratch.js';
import { listMidasFiles, readMidasFile, writeMidasFile, isFsaaSupported } from './fsaaLink.js';

function makeFakeOpfs() {
    const files = new Map();
    return {
        files,
        async getFileHandle(name, opts) {
            if (!files.has(name) && opts?.create) files.set(name, new Uint8Array());
            if (!files.has(name)) throw new Error(`missing ${name}`);
            return {
                async getFile() {
                    const data = files.get(name);
                    return { async arrayBuffer() { return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength); } };
                },
                async createWritable() {
                    let pending = null;
                    return {
                        async write(buf) { pending = new Uint8Array(buf); },
                        async close() { files.set(name, pending); },
                    };
                },
            };
        },
        async removeEntry(name) { files.delete(name); },
    };
}

test('ScratchTilePager spills LRU tiles to OPFS and hydrates them back', async () => {
    const opfs = makeFakeOpfs();
    const pager = new ScratchTilePager({ maxRamBytes: 10, opfsRoot: opfs });
    await pager.put(tileKey('L1', 0, 0), new Uint8Array([1, 2, 3, 4, 5, 6]));
    await pager.put(tileKey('L1', 1, 0), new Uint8Array([7, 8, 9, 10, 11, 12]));
    const s = pager.stats();
    assert.equal(s.spilledTiles, 1);
    assert.equal(s.ramTiles, 1);
    const hydrated = await pager.get(tileKey('L1', 0, 0));
    assert.deepEqual([...hydrated], [1, 2, 3, 4, 5, 6]);
});

test('FSAA linked folder lists, writes, and reads only .midas files', async () => {
    assert.equal(isFsaaSupported({}), false);
    const store = new Map([['notes.txt', 'ignore']]);
    const dir = {
        async *values() {
            for (const name of store.keys()) yield { kind: 'file', name };
        },
        async getFileHandle(name, opts) {
            if (!store.has(name) && opts?.create) store.set(name, '');
            return {
                async getFile() { return { async text() { return store.get(name); } }; },
                async createWritable() {
                    let data = '';
                    return {
                        async write(c) { data = c; },
                        async close() { store.set(name, data); },
                    };
                },
            };
        },
    };
    await writeMidasFile(dir, 'hero.midas', '{"version":1}');
    await assert.rejects(() => writeMidasFile(dir, 'bad.other', '{}'), /\.midas/);
    const listed = await listMidasFiles(dir);
    assert.deepEqual(listed.map(f => f.name), ['hero.midas']);
    assert.equal(await readMidasFile(dir, 'hero.midas'), '{"version":1}');
});
