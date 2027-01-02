import test from 'node:test';
import assert from 'node:assert/strict';
import { LazyWasmWorkerPool, WORKER_LANES } from './workerPool.js';

test('LazyWasmWorkerPool supports all 6 lanes lazily and terminates cleanly', async () => {
    assert.deepEqual(WORKER_LANES, ['raster', 'vector', 'export', 'layout', 'ml', 'io']);
    let spawned = 0;
    const pool = new LazyWasmWorkerPool({
        scripts: Object.fromEntries(WORKER_LANES.map(l => [l, `/workers/${l}.js`])),
        createWorker() {
            spawned++;
            const listeners = [];
            return {
                addEventListener(t, fn) { if (t === 'message') listeners.push(fn); },
                postMessage(msg) {
                    for (const fn of listeners) fn({ data: { id: msg.id, result: `${msg.lane}:${msg.task}` } });
                },
                terminate() {},
            };
        },
    });
    assert.equal(pool.activeLanes().length, 0);
    assert.equal(await pool.run('vector', 'dcel'), 'vector:dcel');
    assert.equal(await pool.run('export', 'pdfx4'), 'export:pdfx4');
    assert.equal(spawned, 2);
    assert.deepEqual(pool.activeLanes(), ['vector', 'export']);
    pool.terminate();
    assert.equal(pool.activeLanes().length, 0);
});
