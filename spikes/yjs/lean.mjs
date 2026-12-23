// Spike only: what lowers the cost. node --expose-gc lean.mjs <file>
import { readFileSync } from 'node:fs';
import * as Y from 'yjs';
import { pageFromY, pageToY } from './mirror.mjs';
import { compactPage } from '../../apps/server/src/lib/compact.ts';

const text = readFileSync(process.argv[2], 'utf8');
const heap = () => { gc(); return process.memoryUsage().heapUsed + process.memoryUsage().arrayBuffers; };
const mb = n => +(n / 1e6).toFixed(1);

let before = heap();
const data = JSON.parse(text);
const plainHeapMB = mb(heap() - before);

const load = pages => {
    const states = pages.map(p => { const d = new Y.Doc(); d.getMap('pages').set(p.id, pageToY(p)); return Y.encodeStateAsUpdate(d); });
    const start = heap(), t = performance.now();
    const docs = states.map(s => { const d = new Y.Doc(); Y.applyUpdate(d, s); return d; });
    docs.forEach(d => [...d.getMap('pages').values()].forEach(pageFromY));
    const ms = Math.round(performance.now() - t), heapMB = mb(heap() - start);
    return { nodes: pages.reduce((n, p) => n + p.nodes.length, 0), stateMB: mb(states.reduce((n, s) => n + s.length, 0)), ms, heapMB, keep: docs.length };
};
const biggest = [...data.pages].sort((a, b) => b.nodes.length - a.nodes.length)[0];
const props = o => o.pages.reduce((n, p) => n + p.nodes.reduce((m, x) => m + Object.keys(x).length, 0), 0);
const compact = data.pages.map(compactPage);
console.log({ plainHeapMB, propsFull: props(data), propsCompact: props({ pages: compact }), all: load(data.pages), allCompact: load(compact), biggestPage: load([biggest]), biggestPageCompact: load([compactPage(biggest)]) });
