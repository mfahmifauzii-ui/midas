// The canvas's wheel pan glides to where the wheel asked (as Lenis does for a page), and gives way to anything else that moves the camera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSmoothPan } from '../src/engine/smoothPan.js';

function setup({ reduced = false } = {}) {
    const camera = { x: 0, y: 0 }, queue = [];
    let now = 0, draws = 0;
    const pan = createSmoothPan({ camera: () => camera, frame: fn => queue.push(fn), draw: () => draws++, reduced: () => reduced, now: () => now });
    const step = (ms = 16) => { now += ms; queue.splice(0).forEach(fn => fn()); };
    const run = () => { for (let i = 0; i < 200 && queue.length; i++) step(); };
    return { camera, pan, step, run, pending: () => queue.length, draws: () => draws };
}

test('a wheel step glides: part of the way on the first frame, exactly there in the end, then no more frames', () => {
    const t = setup();
    t.pan(0, -100);
    t.step();
    assert.ok(t.camera.y < 0 && t.camera.y > -100, `${t.camera.y}`);
    t.run();
    assert.equal(t.camera.y, -100);
    assert.equal(t.pending(), 0);
});

test('a second wheel step adds to where the first was going', () => {
    const t = setup();
    t.pan(-60, 0);
    t.step();
    t.pan(-60, 0);
    t.run();
    assert.equal(t.camera.x, -120);
});

test('something else moving the camera (fit, zoom, a drag) stops the glide where it was put', () => {
    const t = setup();
    t.pan(0, -100);
    t.step();
    t.camera.x = 500;
    t.camera.y = 40;
    t.run();
    assert.deepEqual([t.camera.x, t.camera.y], [500, 40]);
    t.pan(0, -10);
    t.run();
    assert.deepEqual([t.camera.x, t.camera.y], [500, 30]);
});

test('with reduced motion the camera jumps', () => {
    const t = setup({ reduced: true });
    t.pan(5, 7);
    assert.deepEqual([t.camera.x, t.camera.y, t.pending()], [5, 7, 0]);
    assert.equal(t.draws(), 1);
});
