import test from 'node:test';
import assert from 'node:assert/strict';
import { createCrdtState, importFig, importHtmlTailwind, importPsd, importSvg, openDocument } from '@midas/builder-core';

test('Fase 7: round-trip SVG, PSD, PDF, Fig, and HTML/Tailwind reverse-parse', () => {
    const doc = openDocument(JSON.stringify({
        pages: [{
            id: 'p1',
            name: 'Banner',
            nodes: [
                { id: 'f1', name: 'Card', type: 'frame', x: 10, y: 20, w: 320, h: 120, radius: 12, layout: 'vertical', gap: 8, fill: '#1677ff' },
                { id: 't1', name: 'Title', type: 'text', text: 'Midas v2', x: 24, y: 36, w: 120, h: 24, fontSize: 18, fill: '#ffffff' },
            ],
        }],
        variables: {
            collections: [{ id: 'c1', name: 'Brand' }],
            items: [{ id: 'v1', name: 'accent', collectionId: 'c1', type: 'color', valuesByMode: { light: '#1677ff' } }],
        },
    }));

    const svg = doc.exportSvg('p1');
    assert.ok(svg.includes('<svg') && svg.includes('Midas v2'));
    assert.equal(importSvg(svg).pages[0].nodes.length, 2);

    const psd = doc.exportPsdBytes('p1');
    assert.equal(String.fromCharCode(...psd.slice(0, 4)), '8BPS');
    assert.equal(importPsd(psd).pages[0].nodes.length, 2);

    const pdf = doc.exportPdfBytes('p1');
    assert.equal(String.fromCharCode(...pdf.slice(0, 8)), '%PDF-1.4');

    const figJson = new TextEncoder().encode(JSON.stringify({
        name: 'Figma Page',
        document: { children: [{ id: '1:1', name: 'Hero', absoluteBoundingBox: { x: 0, y: 0, width: 400, height: 300 } }] },
    }));
    assert.equal(importFig(figJson).pages[0].name, 'Figma Page');

    const tw = importHtmlTailwind('<div class="flex flex-col gap-4 bg-[#1677ff] rounded-lg"><p class="text-white">Hi</p></div>');
    assert.equal(tw.pages[0].nodes.length, 2);
    assert.equal(tw.pages[0].nodes[0].gap, 16);

    assert.ok(doc.exportCode('html', 'p1').includes('<!doctype html>'));
    assert.ok(doc.exportCode('css', 'p1').includes('background: #1677ff'));
    assert.ok(doc.exportCode('tailwind', 'p1').includes('flex-col'));
    assert.ok(doc.exportCode('react', 'p1', 'BannerCard').includes('React.forwardRef'));
    assert.ok(doc.exportCode('swiftui', 'p1', 'BannerCard').includes('public struct BannerCard: View'));
    const dtcg = JSON.parse(doc.exportCode('dtcg'));
    assert.equal(dtcg.Brand.accent.$value, '#1677ff');

    const snap = doc.offlineSnapshot('doc-7', 1);
    assert.equal(snap.dirty, true);
    assert.ok(snap.checksum.length === 16);
    doc.free();
});

test('Fase 7: CRDT merge is commutative and deterministic', () => {
    const a = createCrdtState('alpha');
    const b = createCrdtState('beta');
    a.set('n1', 'x', 10);
    b.set('n1', 'x', 25);
    b.set('n1', 'label', 'Synced');

    const sa = a.state();
    const sb = b.state();
    a.merge(sb);
    b.merge(sa);
    assert.deepEqual(a.materialize(), b.materialize());
    assert.equal(a.materialize().n1.x, 25);
    assert.equal(a.materialize().n1.label, 'Synced');
    a.free();
    b.free();
});
