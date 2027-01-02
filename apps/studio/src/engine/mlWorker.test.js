import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalMlBridge } from './mlWorker.js';

test('LocalMlBridge falls back to CPU when WebGPU is unavailable', async () => {
    let called = false;
    const bridge = new LocalMlBridge({
        cpuFallback(rgba) {
            called = true;
            const out = new Uint8Array(rgba);
            out[3] = 0;
            return out;
        },
    });
    const backend = await bridge.init({});
    assert.equal(backend, 'cpu');
    const res = await bridge.removeBackground(new Uint8Array([255, 255, 255, 255]), 1, 1);
    assert.equal(called, true);
    assert.equal(res.backend, 'cpu');
    assert.equal(res.rgba[3], 0);
});

test('LocalMlBridge dispatches to lazy WebGPU worker when adapter is available', async () => {
    const fakeWorker = {
        listeners: [],
        addEventListener(t, fn) { if (t === 'message') this.listeners.push(fn); },
        postMessage(msg) {
            const out = new Uint8Array(msg.payload.rgba);
            out[3] = 128;
            for (const fn of this.listeners) fn({ data: { id: msg.id, result: out } });
        },
        terminate() {},
    };
    const bridge = new LocalMlBridge({
        workerUrl: '/workers/ml.js',
        createWorker: () => fakeWorker,
    });
    const backend = await bridge.init({ gpu: { requestAdapter: async () => ({}) } });
    assert.equal(backend, 'webgpu');
    const sel = await bridge.selectSubject(new Uint8Array([10, 20, 30, 255]), 1, 1);
    assert.equal(sel.backend, 'webgpu');
    assert.equal(sel.mask[0], 128);
    bridge.dispose();
});
