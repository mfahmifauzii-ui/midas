// Spike only: node --expose-gc measure.mjs <file> <file|page>. One row per run.
import { readFileSync } from 'node:fs';
import * as Y from 'yjs';
import { pageFromY, pageToY, toY } from './mirror.mjs';

const [path, layout] = process.argv.slice(2);
const data = JSON.parse(readFileSync(path, 'utf8'));
delete data.assets;
const jsonBytes = Buffer.byteLength(JSON.stringify(data));
const ms = fn => { const t = performance.now(); const r = fn(); return [r, Math.round(performance.now() - t)]; };
const heap = () => { gc(); return process.memoryUsage().heapUsed + process.memoryUsage().arrayBuffers; };

const onePage = page => { const d = new Y.Doc(); d.getMap('pages').set(page.id, pageToY(page)); return d; };
const docs = layout === 'page' ? data.pages.map(onePage) : [toY(data)];
const states = docs.map(d => Y.encodeStateAsUpdate(d));

const before = heap();
const [loaded, applyMs] = ms(() => states.map(s => { const d = new Y.Doc(); Y.applyUpdate(d, s); return d; }));
const added = heap() - before;
const [, readMs] = ms(() => loaded.flatMap(d => [...d.getMap('pages').values()].map(pageFromY)));

const node = [...loaded[0].getMap('pages').values()][0].get('nodes').values().next().value;
let editBytes = 0;
loaded[0].on('update', u => { editBytes = u.length; });
node.set('fill', '#123456');

const state = states.reduce((n, s) => n + s.length, 0);
console.log(JSON.stringify({ file: path.split('/').pop(), layout, jsonMB: +(jsonBytes / 1e6).toFixed(2), stateMB: +(state / 1e6).toFixed(2), stateRatio: +(state / jsonBytes).toFixed(2), applyMs, readMs, heapMB: Math.round(added / 1e6), heapRatio: +(added / jsonBytes).toFixed(1), editBytes }));
