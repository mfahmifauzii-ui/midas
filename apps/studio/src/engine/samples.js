// Built-in Bleed-matched sample document embedded directly in Midas.
// Uses Midas's exact flat `{ id, name, nodes: [...parentId] }` document format.
// Includes "Fieldnote — Design System" (3 pages: Product, Shaders & Vectors, Components)
// with 8 real live procedural shader cards matching anomalyco/bleed's showcase.blood.

/**
 * Builds the complete Bleed-matched "Fieldnote — Design System" sample document.
 * @param {{ node: Function, paintOf: Function, uid: Function, defaultTokens: Function }} ctx
 */
export function buildFieldnoteSample({ node, paintOf, uid, defaultTokens }) {
    const strokeOf = (color, width = 1, align = 'inside') => ({
        stroke: color,
        strokeWidth: width,
        strokeAlign: align,
    });
    const txt = (nodes, parentId, name, text, x, y, w, h, opts = {}) => {
        const n = node('text', {
            name,
            parentId,
            text,
            x, y, w, h,
            fontSize: opts.size ?? 13,
            fontWeight: opts.weight ?? 500,
            fontFamily: 'Inter',
            lineHeight: opts.lineHeight ?? 1.35,
            textAlign: opts.align ?? 'left',
            fills: paintOf(opts.color ?? '#f4f4f5'),
        });
        nodes.push(n);
        return n;
    };
    const box = (nodes, parentId, type, name, x, y, w, h, opts = {}) => {
        const props = {
            name,
            parentId,
            x, y, w, h,
            fills: opts.fill === 'transparent' ? [] : paintOf(opts.fill ?? '#18181b'),
            radius: opts.radius ?? 0,
            clip: opts.clip ?? (type === 'frame'),
            ...(opts.stroke ? strokeOf(opts.stroke, opts.strokeWidth ?? 1, opts.strokeAlign ?? 'inside') : {}),
            ...(opts.liveShader ? { liveShader: opts.liveShader } : {}),
            ...(opts.opacity != null ? { opacity: opts.opacity } : {}),
        };
        const n = node(type, props);
        nodes.push(n);
        return n;
    };
    const waveform = (nodes, parentId, prefix, x, y, w, h, count, activeRatio = 0.65, colorActive = '#f4f4f5', colorIdle = '#3f3f46', accentIdx = -1) => {
        const gap = Math.max(2, Math.floor(w / (count * 2.2)));
        const bw = Math.max(2, (w - gap * (count - 1)) / count);
        for (let i = 0; i < count; i++) {
            const amp = 0.22 + 0.72 * Math.abs(Math.sin(i * 0.72 + 0.4) * Math.cos(i * 0.31));
            const bh = Math.max(4, Math.round(h * amp));
            const bx = x + i * (bw + gap);
            const by = y + (h - bh) / 2;
            const fill = i === accentIdx ? '#e12631' : (i / count < activeRatio ? colorActive : colorIdle);
            box(nodes, parentId, 'rect', `${prefix} ${i + 1}`, Math.round(bx), Math.round(by), Math.round(bw), bh, { fill, radius: 2 });
        }
    };
    const takeCard = (nodes, parentId, code, title, meta, dur, x, y, w, h, active = false) => {
        const c = box(nodes, parentId, 'frame', title, x, y, w, h, {
            fill: '#18181b',
            stroke: active ? '#e12631' : '#2c2c32',
            radius: 12,
        });
        txt(nodes, c.id, 'Code', code, 16, 14, 60, 16, { size: 10.5, weight: 600, color: active ? '#fb7b78' : '#71717a' });
        txt(nodes, c.id, 'Duration', dur, w - 66, 14, 50, 16, { size: 10.5, weight: 500, color: '#9898a2', align: 'right' });
        waveform(nodes, c.id, 'Wave', 16, 42, w - 32, 42, 22, active ? 0.62 : 0.42, active ? '#e12631' : '#52525b', '#2e2e34');
        txt(nodes, c.id, 'Title', title, 16, h - 44, w - 32, 18, { size: 13, weight: 600, color: '#f4f4f5' });
        txt(nodes, c.id, 'Meta', meta, 16, h - 24, w - 32, 15, { size: 10.5, weight: 400, color: '#9898a2' });
    };

    // ===== Page 1: Product =====
    const p1Nodes = [];
    const studio = box(p1Nodes, null, 'frame', 'Desktop — Studio', 0, 0, 1200, 740, { fill: '#111113', stroke: '#2c2c32', radius: 14 });
    const topbar = box(p1Nodes, studio.id, 'frame', 'Top Bar', 0, 0, 1200, 56, { fill: '#141416', stroke: '#2c2c32' });
    box(p1Nodes, topbar.id, 'ellipse', 'Rec Dot', 20, 24, 8, 8, { fill: '#e12631' });
    txt(p1Nodes, topbar.id, 'Brand', 'FIELDNOTE', 36, 19, 90, 18, { size: 12, weight: 700 });
    txt(p1Nodes, topbar.id, 'Model', 'MK II', 124, 21, 50, 14, { size: 10, weight: 500, color: '#71717a' });
    txt(p1Nodes, topbar.id, 'Title', 'Kyoto Field Trip / Day 03', 480, 19, 240, 18, { size: 12, weight: 500, color: '#d4d4d8', align: 'center' });
    box(p1Nodes, topbar.id, 'rect', 'Export Btn', 1020, 14, 68, 28, { fill: '#222226', stroke: '#3f3f46', radius: 6 });
    txt(p1Nodes, topbar.id, 'Export Label', 'Export', 1020, 20, 68, 16, { size: 11.5, weight: 500, align: 'center' });
    box(p1Nodes, topbar.id, 'rect', 'New Take Btn', 1098, 14, 82, 28, { fill: '#e12631', radius: 6 });
    txt(p1Nodes, topbar.id, 'New Take Label', 'New Take', 1098, 20, 82, 16, { size: 11.5, weight: 600, color: '#ffffff', align: 'center' });

    const side = box(p1Nodes, studio.id, 'frame', 'Sidebar', 0, 56, 228, 684, { fill: '#141416', stroke: '#2c2c32' });
    txt(p1Nodes, side.id, 'Sessions Heading', 'SESSIONS', 20, 20, 160, 16, { size: 10, weight: 600, color: '#9898a2' });
    [['Kyoto Rain — 04', '6', true], ['Harbor Foghorn', '4', false], ['Subway Line G', '9', false], ['Pine Ridge Wind', '3', false], ['Tape Loop Study', '11', false]].forEach(([name, count, active], i) => {
        const ry = 44 + i * 36;
        box(p1Nodes, side.id, 'rect', `Session Row ${i + 1}`, 12, ry, 204, 30, { fill: active ? '#222226' : '#18181b', radius: 6 });
        txt(p1Nodes, side.id, name, name, 22, ry + 7, 150, 16, { size: 12, weight: active ? 600 : 450, color: active ? '#f4f4f5' : '#a1a1aa' });
        txt(p1Nodes, side.id, `Count ${i + 1}`, count, 180, ry + 7, 26, 16, { size: 11, weight: 500, color: '#71717a', align: 'right' });
    });
    txt(p1Nodes, side.id, 'Inputs Heading', 'INPUTS', 20, 246, 160, 16, { size: 10, weight: 600, color: '#9898a2' });
    [['CH 1 · XY Stereo L', '-12.4 dB', 128, 270], ['CH 2 · XY Stereo R', '-13.1 dB', 114, 326]].forEach(([lbl, db, mw, my], i) => {
        box(p1Nodes, side.id, 'rect', `CH${i + 1} Card`, 12, my, 204, 48, { fill: '#18181b', stroke: '#2c2c32', radius: 8 });
        txt(p1Nodes, side.id, `CH${i + 1} Label`, lbl, 22, my + 8, 130, 14, { size: 11, weight: 500 });
        txt(p1Nodes, side.id, `CH${i + 1} dB`, db, 152, my + 8, 54, 14, { size: 10, weight: 500, color: '#9898a2', align: 'right' });
        box(p1Nodes, side.id, 'rect', `CH${i + 1} Meter Bg`, 22, my + 30, 184, 4, { fill: '#27272a', radius: 2 });
        box(p1Nodes, side.id, 'rect', `CH${i + 1} Meter`, 22, my + 30, mw, 4, { fill: '#e12631', radius: 2 });
    });

    const main = box(p1Nodes, studio.id, 'frame', 'Main Content', 228, 56, 972, 684, { fill: '#111113' });
    const hero = box(p1Nodes, main.id, 'frame', 'Hero — Active Session', 28, 24, 916, 176, {
        fill: '#1a1114',
        stroke: '#3a2225',
        radius: 16,
        liveShader: { id: 'mesh-gradient', params: { speed: 0.7, scale: 3.5, intensity: 0.7 } },
    });
    txt(p1Nodes, hero.id, 'Hero Eyebrow', 'ACTIVE SESSION · 96 KHZ / 32-BIT FLOAT', 32, 28, 360, 16, { size: 10.5, weight: 600, color: '#ffffff' });
    txt(p1Nodes, hero.id, 'Hero Title', 'Kyoto Rain — Take 04', 32, 52, 420, 38, { size: 28, weight: 650, color: '#ffffff' });
    txt(p1Nodes, hero.id, 'Hero Meta', '00:04:18.42 · Peak -6.2 dBFS · XY Cardioid · 14 markers', 32, 94, 420, 18, { size: 12, weight: 450, color: '#e4e4e7' });
    waveform(p1Nodes, hero.id, 'Hero Wave', 490, 42, 390, 92, 34, 0.72, '#ffffff', '#71717a', 24);

    txt(p1Nodes, main.id, 'Takes Heading', 'Recent Takes', 28, 224, 200, 20, { size: 14, weight: 600 });
    txt(p1Nodes, main.id, 'Takes Count', '6 takes · 312 MB', 784, 226, 160, 16, { size: 11, weight: 500, color: '#71717a', align: 'right' });
    const takes = [
        ['T-04', 'Cedar Eaves Rain', '96 kHz · WAV · -6.2 dB', '04:18', true],
        ['T-03', 'Temple Bell Dusk', '96 kHz · WAV · -3.8 dB', '02:41', false],
        ['T-02', 'Kamo River Bridge', '96 kHz · WAV · -11.0 dB', '06:04', false],
        ['T-01', 'Morning Bamboo', '48 kHz · WAV · -14.5 dB', '03:52', false],
        ['T-05', 'Station Turnstile', '96 kHz · WAV · -5.1 dB', '01:29', false],
        ['T-06', 'Lantern Alley', '96 kHz · WAV · -9.4 dB', '05:14', false],
    ];
    takes.forEach(([code, title, meta, dur, active], i) => {
        takeCard(p1Nodes, main.id, code, title, meta, dur, 28 + (i % 3) * 310, 256 + Math.floor(i / 3) * 172, 296, 158, active);
    });
    const pill = box(p1Nodes, main.id, 'frame', 'Transport Pill', 236, 610, 500, 52, { fill: '#18181b', stroke: '#2c2c32', radius: 26 });
    txt(p1Nodes, pill.id, 'Timecode', '00:04:18.42', 28, 17, 110, 18, { size: 13, weight: 600 });
    box(p1Nodes, pill.id, 'ellipse', 'Stop Btn', 208, 18, 16, 16, { fill: '#3f3f46' });
    box(p1Nodes, pill.id, 'ellipse', 'Rec Btn', 240, 12, 28, 28, { fill: '#e12631' });
    box(p1Nodes, pill.id, 'ellipse', 'Play Btn', 284, 18, 16, 16, { fill: '#3f3f46' });
    txt(p1Nodes, pill.id, 'Peak', 'PEAK -6.2 dB', 382, 19, 92, 14, { size: 10.5, weight: 500, color: '#9898a2', align: 'right' });

    const phone = box(p1Nodes, null, 'frame', '01 · Library', 1260, 0, 390, 740, { fill: '#111113', stroke: '#2c2c32', radius: 36 });
    txt(p1Nodes, phone.id, 'Status Time', '9:41', 28, 18, 60, 16, { size: 12, weight: 600 });
    txt(p1Nodes, phone.id, 'Screen Title', 'Library', 24, 62, 220, 34, { size: 28, weight: 700 });
    const mh = box(p1Nodes, phone.id, 'frame', 'Mobile Hero', 24, 112, 342, 148, {
        fill: '#1a1114',
        stroke: '#3a2225',
        radius: 18,
        liveShader: { id: 'aurora', params: { speed: 0.9, scale: 4.0, intensity: 0.7 } },
    });
    txt(p1Nodes, mh.id, 'MH Eyebrow', 'LATEST · 96 KHZ', 20, 20, 200, 14, { size: 10, weight: 600, color: '#e4e4e7' });
    txt(p1Nodes, mh.id, 'MH Title', 'Kyoto Rain', 20, 40, 260, 28, { size: 22, weight: 700, color: '#ffffff' });
    waveform(p1Nodes, mh.id, 'MH Wave', 20, 84, 302, 42, 26, 0.65, '#ffffff', '#71717a');
    takes.slice(0, 4).forEach(([code, title, meta, dur], i) => takeCard(p1Nodes, phone.id, code, title, meta, dur, 24, 280 + i * 108, 342, 96, i === 0));

    // ===== Page 2: Shaders & Vectors (exact coords from anomalyco/bleed showcase.blood) =====
    const p2Nodes = [];
    const shaderCards = [
        ['mesh-gradient', 'Mesh Gradient'],
        ['aurora', 'Aurora'],
        ['liquid-metal', 'Liquid Metal'],
        ['grain-gradient', 'Grain Gradient'],
        ['halftone', 'Halftone'],
        ['chromatic-glass', 'Chromatic Glass'],
        ['god-rays', 'God Rays'],
        ['paper-texture', 'Paper Texture'],
    ];
    shaderCards.forEach(([id, label], i) => {
        const sx = (i % 4) * 344;
        const sy = Math.floor(i / 4) * 304;
        box(p2Nodes, null, 'frame', label, sx, sy, 320, 240, {
            fill: '#18181b',
            stroke: '#2c2c32',
            radius: 20,
            clip: true,
            liveShader: { id, params: { speed: 1.0, scale: 4.0, intensity: 0.7 } },
        });
        txt(p2Nodes, null, `${label} Label`, label, sx, sy + 252, 320, 22, { size: 13.5, weight: 500, color: '#e4e4e7' });
    });

    const vf = box(p2Nodes, null, 'frame', 'Vectors & Booleans', 0, 624, 1352, 280, { fill: '#18181b', stroke: '#2c2c32', radius: 20 });
    txt(p2Nodes, vf.id, 'Heading', 'VECTORS & LIVE BOOLEANS', 48, 24, 320, 18, { size: 11, weight: 600, color: '#9898a2' });
    box(p2Nodes, vf.id, 'ellipse', 'Donut Outer', 64, 72, 120, 120, { fill: '#f4f4f5' });
    box(p2Nodes, vf.id, 'ellipse', 'Donut Hole', 94, 102, 60, 60, { fill: '#18181b' });
    box(p2Nodes, vf.id, 'ellipse', 'Arc Outer', 248, 72, 120, 120, { fill: '#e12631' });
    box(p2Nodes, vf.id, 'ellipse', 'Arc Hole', 270, 94, 76, 76, { fill: '#18181b' });
    box(p2Nodes, vf.id, 'rect', 'Arc Cut', 260, 142, 96, 56, { fill: '#18181b' });
    box(p2Nodes, vf.id, 'rect', 'Rounded Hexagon', 432, 72, 120, 120, { fill: '#222226', stroke: '#f4f4f5', strokeWidth: 2, radius: 22 });
    box(p2Nodes, vf.id, 'rect', '8-Point Star', 626, 82, 100, 100, { fill: '#f4f4f5', radius: 12 });
    const bez = box(p2Nodes, vf.id, 'frame', 'Cubic Bezier', 800, 72, 120, 120, { fill: '#141416', stroke: '#2c2c32', radius: 14 });
    box(p2Nodes, bez.id, 'rect', 'Curve 1', 16, 74, 28, 4, { fill: '#e12631', radius: 2 });
    box(p2Nodes, bez.id, 'rect', 'Curve 2', 42, 42, 34, 4, { fill: '#e12631', radius: 2 });
    box(p2Nodes, bez.id, 'rect', 'Curve 3', 74, 62, 30, 4, { fill: '#e12631', radius: 2 });
    const bsub = box(p2Nodes, vf.id, 'frame', 'Boolean / Subtract', 984, 72, 120, 120, { fill: 'transparent' });
    box(p2Nodes, bsub.id, 'rect', 'Base', 8, 8, 104, 104, { fill: '#f4f4f5', radius: 20 });
    box(p2Nodes, bsub.id, 'ellipse', 'Cutout', 46, 28, 64, 64, { fill: '#18181b' });
    const bexc = box(p2Nodes, vf.id, 'frame', 'Boolean / Exclude', 1168, 72, 120, 120, { fill: 'transparent' });
    box(p2Nodes, bexc.id, 'ellipse', 'Circle A', 6, 20, 76, 76, { fill: '#e12631' });
    box(p2Nodes, bexc.id, 'ellipse', 'Circle B', 38, 20, 76, 76, { fill: '#e12631', opacity: 0.72 });
    box(p2Nodes, bexc.id, 'ellipse', 'Overlap', 42, 30, 36, 56, { fill: '#18181b' });
    ['Donut Ring', 'Arc Gauge', 'Rounded Polygon', '8-Point Star', 'Cubic Bezier', 'Subtract', 'Exclude'].forEach((lbl, i) => {
        txt(p2Nodes, vf.id, `${lbl} Label`, lbl, 48 + i * 184, 218, 152, 20, { size: 12.5, weight: 500, color: '#9898a2', align: 'center' });
    });

    // ===== Page 3: Components =====
    const p3Nodes = [];
    const kit = box(p3Nodes, null, 'frame', 'Component Kit', 0, 0, 980, 440, { fill: '#141416', stroke: '#2c2c32', radius: 16 });
    txt(p3Nodes, kit.id, 'Title', 'Fieldnote Components', 40, 32, 340, 28, { size: 20, weight: 650 });
    txt(p3Nodes, kit.id, 'Sub', 'Reusable primitives built from Theme tokens (no local styles).', 40, 64, 480, 18, { size: 12, weight: 400, color: '#9898a2' });
    box(p3Nodes, kit.id, 'rect', 'Button / Primary', 40, 112, 128, 36, { fill: '#e12631', radius: 8 });
    txt(p3Nodes, kit.id, 'Primary Label', 'New Take', 40, 121, 128, 18, { size: 12.5, weight: 600, color: '#ffffff', align: 'center' });
    box(p3Nodes, kit.id, 'rect', 'Button / Secondary', 184, 112, 128, 36, { fill: '#222226', stroke: '#3f3f46', radius: 8 });
    txt(p3Nodes, kit.id, 'Secondary Label', 'Export', 184, 121, 128, 18, { size: 12.5, weight: 500, align: 'center' });
    box(p3Nodes, kit.id, 'rect', 'Button / Ghost', 328, 112, 116, 36, { fill: 'transparent', stroke: '#2c2c32', radius: 8 });
    txt(p3Nodes, kit.id, 'Ghost Label', 'Cancel', 328, 121, 116, 18, { size: 12.5, weight: 500, color: '#a1a1aa', align: 'center' });
    const sp = box(p3Nodes, kit.id, 'frame', 'Shader Pill', 468, 112, 160, 36, {
        fill: '#18181b',
        stroke: '#3f3f46',
        radius: 18,
        liveShader: { id: 'chromatic-glass', params: { speed: 1.0, scale: 4.0, intensity: 0.7 } },
    });
    txt(p3Nodes, sp.id, 'SP Label', 'Live Shader', 0, 9, 160, 18, { size: 12, weight: 600, color: '#ffffff', align: 'center' });
    box(p3Nodes, kit.id, 'rect', 'Input / Search', 40, 178, 280, 38, { fill: '#18181b', stroke: '#2c2c32', radius: 8 });
    txt(p3Nodes, kit.id, 'Input Placeholder', 'Search recordings, markers…', 56, 188, 240, 18, { size: 12, weight: 400, color: '#71717a' });
    takeCard(p3Nodes, kit.id, 'T-04', 'Cedar Eaves Rain', '96 kHz · WAV · -6.2 dB', '04:18', 40, 244, 300, 158, true);
    takeCard(p3Nodes, kit.id, 'T-02', 'Kamo River Bridge', '96 kHz · WAV · -11.0 dB', '06:04', 360, 244, 300, 158, false);

    const p1 = { id: uid(), name: 'Product', bg: '#111112', nodes: p1Nodes };
    const p2 = { id: uid(), name: 'Shaders & Vectors', bg: '#111112', nodes: p2Nodes };
    const p3 = { id: uid(), name: 'Components', bg: '#111112', nodes: p3Nodes };

    return {
        format: 'midas',
        version: 1,
        name: 'Fieldnote — Design System',
        pageId: p1.id,
        pages: [p1, p2, p3],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}

import { combine, resultPathOf } from '@midas/builder-core';

/**
 * Built-in Playground sample: Boolean Operations Lab (Union, Subtract, Intersect, Exclude)
 * computed by Midas's real boolean engine (`combine` + `resultPathOf`), rendered as true
 * combined paths with cutout holes — matching Bleed & FigCraft.
 */
export function buildBooleanLabSample({ node, paintOf, uid, defaultTokens }) {
    const nodes = [];
    const board = node('frame', { name: 'Boolean Operations Lab', x: 0, y: 0, w: 960, h: 460, fills: paintOf('#111113'), stroke: '#2c2c32', strokeWidth: 1, radius: 14, clip: true });
    nodes.push(board);
    nodes.push(node('text', { name: 'Title', parentId: board.id, text: 'Boolean Operations Lab', x: 36, y: 28, w: 420, h: 32, fontSize: 22, fontWeight: 650, fontFamily: 'Inter', fills: paintOf('#f4f4f5') }));
    nodes.push(node('text', { name: 'Subtitle', parentId: board.id, text: 'Computed with Midas combine(): Union, Subtract, Intersect, Exclude.', x: 36, y: 60, w: 620, h: 20, fontSize: 12.5, fontWeight: 400, fontFamily: 'Inter', fills: paintOf('#9898a2') }));

    const sqPoly = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    const circlePoly = (cx, cy, r, steps = 40) => Array.from({ length: steps }, (_, k) => {
        const a = (k / steps) * Math.PI * 2;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });

    const ops = [
        ['union', 'Union', '#1677ff'],
        ['subtract', 'Subtract', '#f43f5e'],
        ['intersect', 'Intersect', '#22c55e'],
        ['exclude', 'Exclude', '#a855f7'],
    ];
    ops.forEach(([op, label, color], i) => {
        const cx = 36 + i * 224;
        const card = node('frame', { name: `Card — ${label}`, parentId: board.id, x: cx, y: 108, w: 208, h: 296, fills: paintOf('#18181b'), stroke: '#2c2c32', strokeWidth: 1, radius: 12, clip: true });
        nodes.push(card);
        nodes.push(node('text', { name: `${label} Label`, parentId: card.id, text: label, x: 16, y: 16, w: 176, h: 20, fontSize: 13.5, fontWeight: 600, fontFamily: 'Inter', fills: paintOf('#f4f4f5') }));

        const a = [sqPoly(32, 74, 98, 98)];
        const b = [circlePoly(128, 166, 50, 96)];
        const combined = combine(op, [a, b]);
        for (let k = 0; k < combined.length; k++) {
            const pathProps = resultPathOf([combined[k]], (x, y) => ({ x, y }));
            nodes.push(node('path', {
                name: `${label} Result ${k + 1}`,
                parentId: card.id,
                ...pathProps,
                closed: true,
                fills: paintOf(color),
            }));
        }
        nodes.push(node('text', { name: `${label} Hint`, parentId: card.id, text: `combine(op: ${op})`, x: 16, y: 260, w: 176, h: 18, fontSize: 11, fontWeight: 500, fontFamily: 'Inter', fills: paintOf('#71717a') }));
    });

    const page = { id: uid(), name: 'Boolean Ops', bg: '#0c0c0e', nodes };
    return {
        format: 'midas',
        version: 1,
        name: 'Playground — Boolean Ops Lab',
        pageId: page.id,
        pages: [page],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}

/**
 * Built-in Playground sample: 3D Extrude & Effects Lab (checks 3D face shading and hidden-fill guard).
 */
export function build3DEffectsSample({ node, paintOf, uid, defaultTokens }) {
    const nodes = [];
    const board = node('frame', { name: '3D & Effects Lab', x: 0, y: 0, w: 960, h: 440, fills: paintOf('#111113'), stroke: '#2c2c32', strokeWidth: 1, radius: 14, clip: true });
    nodes.push(board);
    nodes.push(node('text', { name: 'Title', parentId: board.id, text: '3D Extrude & Effects Lab', x: 36, y: 28, w: 460, h: 32, fontSize: 22, fontWeight: 650, fontFamily: 'Inter', fills: paintOf('#f4f4f5') }));
    const prisms = [
        ['Cobalt Prism', 80, 140, '#1677ff', { enabled: true, mode: 'extrude', depth: 56, bevel: 'none', cap: true, rotateX: -22, rotateY: 28, rotateZ: 0, perspective: 28, visible: true }],
        ['Coral Prism', 320, 140, '#ff4d4f', { enabled: true, mode: 'extrude', depth: 42, bevel: 'none', cap: true, rotateX: -18, rotateY: -32, rotateZ: 6, perspective: 35, visible: true }],
        ['Hidden Fill 3D', 560, 140, '#22c55e', { enabled: true, mode: 'extrude', depth: 48, bevel: 'none', cap: true, rotateX: -22, rotateY: 28, rotateZ: 0, perspective: 25, visible: true }, false],
        ['Flat 2D Ref', 760, 140, '#f59e0b', null],
    ];
    prisms.forEach(([name, x, y, color, t3, fillVisible = true]) => {
        const fills = [{ type: 'solid', color, opacity: 1, visible: fillVisible }];
        nodes.push(node('rect', {
            name,
            parentId: board.id,
            x, y, w: 120, h: 120, radius: 14,
            fills,
            ...(t3 ? { transform3d: t3 } : {}),
        }));
        nodes.push(node('text', { name: `${name} Label`, parentId: board.id, text: name, x: x - 10, y: 310, w: 140, h: 20, fontSize: 12, fontWeight: 500, fontFamily: 'Inter', textAlign: 'center', fills: paintOf('#a1a1aa') }));
    });
    const page = { id: uid(), name: '3D & Effects', bg: '#0c0c0e', nodes };
    return {
        format: 'midas',
        version: 1,
        name: 'Playground — 3D & Effects Lab',
        pageId: page.id,
        pages: [page],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}

/**
 * Built-in Playground sample: Photo & Develop Starter (ready for Photo & Develop modes).
 */
export function buildPhotoDevelopSample({ node, paintOf, uid, defaultTokens }) {
    const nodes = [];
    const board = node('frame', { name: 'Photo & Develop Lab', x: 0, y: 0, w: 960, h: 460, fills: paintOf('#111113'), stroke: '#2c2c32', strokeWidth: 1, radius: 14, clip: true });
    nodes.push(board);
    nodes.push(node('text', { name: 'Title', parentId: board.id, text: 'Photo & Develop Lab', x: 36, y: 28, w: 460, h: 32, fontSize: 22, fontWeight: 650, fontFamily: 'Inter', fills: paintOf('#f4f4f5') }));
    const shaders = [
        ['aurora', 'Aurora — Develop Ready'],
        ['mesh-gradient', 'Mesh Gradient — LUT Ready'],
        ['caustics', 'Caustics — Color Grade'],
        ['neon-contours', 'Neon Contours — Blur FX'],
    ];
    shaders.forEach(([id, label], i) => {
        const x = 36 + i * 226;
        const card = node('frame', { name: label, parentId: board.id, x, y: 96, w: 208, h: 290, fills: paintOf('#18181b'), stroke: '#2c2c32', strokeWidth: 1, radius: 12, clip: true, liveShader: { id, params: { speed: 0.8, scale: 4.0, intensity: 0.85 } } });
        nodes.push(card);
        nodes.push(node('text', { name: `${label} Text`, parentId: board.id, text: label, x, y: 398, w: 208, h: 18, fontSize: 11.5, fontWeight: 500, fontFamily: 'Inter', fills: paintOf('#a1a1aa') }));
    });
    const page = { id: uid(), name: 'Photo & Develop', bg: '#0c0c0e', nodes };
    return {
        format: 'midas',
        version: 1,
        name: 'Playground — Photo & Develop Lab',
        pageId: page.id,
        pages: [page],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}

/**
 * Built-in Bleed-exact starter: TeslaNav (`2 pages · 8 images` structure).
 */
export function buildTeslaNavSample({ node, paintOf, uid, defaultTokens }) {
    const assets = {
        'tn-car-blue': '/samples/teslanav/assets/car-blue.png',
        'tn-car-christmas': '/samples/teslanav/assets/car-christmas.png',
        'tn-car-green': '/samples/teslanav/assets/car-green.png',
        'tn-car-pink': '/samples/teslanav/assets/car-pink.png',
        'tn-car-white': '/samples/teslanav/assets/car-white.png',
        'tn-car-yellow': '/samples/teslanav/assets/car-yellow.png',
        'tn-maps-avatar': '/samples/teslanav/assets/maps-avatar.png',
        'tn-scr': '/samples/teslanav/assets/scr-20251129.png',
    };
    const imgFill = assetId => [{ type: 'image', image: assetId, mode: 'fill', opacity: 1, visible: true }];

    const p1Nodes = [];
    const og = node('frame', { name: 'TeslaNav — opengraph-image', x: 0, y: 0, w: 1200, h: 630, fills: paintOf('#0f172a'), stroke: '#1e293b', strokeWidth: 1, radius: 14, clip: true });
    p1Nodes.push(og);
    p1Nodes.push(node('rect', { name: 'Map Backdrop', parentId: og.id, x: 0, y: 0, w: 1200, h: 630, fills: imgFill('tn-maps-avatar'), opacity: 0.3 }));
    p1Nodes.push(node('text', { name: 'Headline', parentId: og.id, text: 'TeslaNav - Waze for Teslas', x: 64, y: 56, w: 720, h: 48, fontSize: 38, fontWeight: 700, fontFamily: 'Inter', fills: paintOf('#ffffff') }));
    p1Nodes.push(node('text', { name: 'Sub', parentId: og.id, text: 'teslanav.com · 2 pages · 8 bundled images', x: 64, y: 112, w: 560, h: 28, fontSize: 18, fontWeight: 500, fontFamily: 'Inter', fills: paintOf('#60a5fa') }));
    const cars = [
        ['tn-car-blue', 'Blue'],
        ['tn-car-christmas', 'Holiday'],
        ['tn-car-green', 'Green'],
        ['tn-car-pink', 'Pink'],
        ['tn-car-white', 'White'],
        ['tn-car-yellow', 'Yellow'],
    ];
    cars.forEach(([assetId, label], i) => {
        const col = i % 3, row = Math.floor(i / 3);
        const card = node('frame', { name: `Car — ${label}`, parentId: og.id, x: 64 + col * 364, y: 168 + row * 216, w: 344, h: 196, fills: paintOf('#1e293b'), stroke: '#334155', strokeWidth: 1, radius: 12, clip: true });
        p1Nodes.push(card);
        p1Nodes.push(node('rect', { name: `${label} Photo`, parentId: card.id, x: 12, y: 12, w: 320, h: 140, radius: 8, fills: imgFill(assetId) }));
        p1Nodes.push(node('text', { name: `${label} Label`, parentId: card.id, text: label, x: 16, y: 162, w: 204, h: 22, fontSize: 14, fontWeight: 600, fontFamily: 'Inter', fills: paintOf('#f8fafc') }));
    });
    const p2Nodes = [];
    const navFrame = node('frame', { name: 'In-Car Navigation UI', x: 0, y: 0, w: 1200, h: 720, fills: paintOf('#0b0f19'), stroke: '#1e293b', strokeWidth: 1, radius: 16, clip: true });
    p2Nodes.push(navFrame);
    p2Nodes.push(node('rect', { name: 'Screenshot', parentId: navFrame.id, x: 420, y: 32, w: 748, h: 656, radius: 12, fills: imgFill('tn-scr') }));
    p2Nodes.push(node('rect', { name: 'Route Card', parentId: navFrame.id, x: 32, y: 32, w: 360, h: 180, radius: 12, fills: paintOf('#111827'), stroke: '#334155', strokeWidth: 1 }));
    p2Nodes.push(node('text', { name: 'ETA', parentId: navFrame.id, text: '18 min · 14.2 km', x: 56, y: 64, w: 310, h: 36, fontSize: 28, fontWeight: 700, fontFamily: 'Inter', fills: paintOf('#f8fafc') }));
    p2Nodes.push(node('text', { name: 'Alert', parentId: navFrame.id, text: 'Supercharger ahead in 4.1 km', x: 56, y: 112, w: 310, h: 22, fontSize: 15, fontWeight: 500, fontFamily: 'Inter', fills: paintOf('#38bdf8') }));
    const p1 = { id: uid(), name: 'OpenGraph', bg: '#020617', nodes: p1Nodes };
    const p2 = { id: uid(), name: 'In-Car UI', bg: '#020617', nodes: p2Nodes };
    return { format: 'midas', version: 1, name: 'TeslaNav', pageId: p1.id, pages: [p1, p2], tokens: defaultTokens(), assets, variables: { collections: [], items: [] } };
}

/**
 * Built-in Bleed-exact starter: Shaders & Vectors (`8 live shaders`).
 */
export function buildShadersVectorsSample({ node, paintOf, uid, defaultTokens }) {
    const nodes = [];
    const board = node('frame', { name: 'Shaders & Vectors', x: 0, y: 0, w: 1080, h: 620, fills: paintOf('#111113'), stroke: '#2c2c32', strokeWidth: 1, radius: 14, clip: true });
    nodes.push(board);
    nodes.push(node('text', { name: 'Title', parentId: board.id, text: 'Shaders & Vectors', x: 36, y: 28, w: 420, h: 32, fontSize: 24, fontWeight: 650, fontFamily: 'Inter', fills: paintOf('#f4f4f5') }));
    nodes.push(node('text', { name: 'Subtitle', parentId: board.id, text: '8 live procedural WGSL shaders', x: 36, y: 62, w: 420, h: 20, fontSize: 13, fontWeight: 400, fontFamily: 'Inter', fills: paintOf('#9898a2') }));
    const shaders = [
        ['mesh-gradient', 'Mesh Gradient'],
        ['aurora', 'Aurora'],
        ['plasma', 'Plasma'],
        ['liquid-marble', 'Liquid Marble'],
        ['chromatic-waves', 'Chromatic Waves'],
        ['caustics', 'Caustics'],
        ['silk-ribbons', 'Silk Ribbons'],
        ['neon-contours', 'Neon Contours'],
    ];
    shaders.forEach(([id, label], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        const x = 36 + col * 256, y = 108 + row * 244;
        const card = node('frame', { name: label, parentId: board.id, x, y, w: 236, h: 220, fills: paintOf('#18181b'), stroke: '#2c2c32', strokeWidth: 1, radius: 12, clip: true, liveShader: { id, params: { speed: 0.7, scale: 4.0, intensity: 0.85 } } });
        nodes.push(card);
        nodes.push(node('text', { name: `${label} Label`, parentId: card.id, text: label, x: 14, y: 186, w: 208, h: 18, fontSize: 12.5, fontWeight: 600, fontFamily: 'Inter', fills: paintOf('#ffffff') }));
    });
    const page = { id: uid(), name: 'Shaders & Vectors', bg: '#0c0c0e', nodes };
    return { format: 'midas', version: 1, name: 'Shaders & Vectors', pageId: page.id, pages: [page], tokens: defaultTokens(), assets: {}, variables: { collections: [], items: [] } };
}

/**
 * Built-in Playground stress test matching Bleed: 5,000 nodes arranged in a dense grid
 * mixing rounded rects, ellipses, borders, and varied palette fills.
 */
export function buildStressSample({ node, paintOf, uid, defaultTokens }, count = 5000) {
    const palette = ['#1677ff', '#38bdf8', '#22c55e', '#f59e0b', '#f43f5e', '#a855f7', '#e4e4e7'];
    const nodes = [];
    const cols = count >= 10000 ? 200 : 100;
    const size = 20;
    const gap = 4;
    for (let i = 0; i < count; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isEllipse = i % 5 === 0;
        nodes.push(node(isEllipse ? 'ellipse' : 'rect', {
            name: `Node ${i + 1}`,
            x: col * (size + gap),
            y: row * (size + gap),
            w: size,
            h: size,
            radius: isEllipse ? 10 : 4,
            fills: paintOf(palette[i % palette.length]),
        }));
    }
    const label = `${count.toLocaleString('en-US')} nodes`;
    const page = { id: uid(), name: `Stress ${label}`, bg: '#0c0c0e', nodes };
    return {
        format: 'midas',
        version: 1,
        name: `Stress ${count >= 1000 ? `${count / 1000}k` : count}`,
        pageId: page.id,
        pages: [page],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}
export function buildStress5kSample(ctx) {
    return buildStressSample(ctx, 5000);
}

/**
 * Built-in Playground sample: CMS Dashboard built with Midas design-system layout tokens.
 */
export function buildCmsSample({ node, paintOf, uid, defaultTokens }) {
    const nodes = [];
    const box = (parentId, type, name, x, y, w, h, opts = {}) => {
        const n = node(type, {
            name,
            parentId,
            x, y, w, h,
            radius: opts.radius ?? 0,
            fills: opts.fill === 'transparent' ? [] : paintOf(opts.fill ?? '#ffffff'),
            clip: opts.clip ?? (type === 'frame'),
            ...(opts.stroke ? { stroke: opts.stroke, strokeWidth: opts.strokeWidth ?? 1 } : {}),
        });
        nodes.push(n);
        return n;
    };
    const txt = (parentId, name, text, x, y, w, h, opts = {}) => {
        const n = node('text', {
            name,
            parentId,
            text,
            x, y, w, h,
            fontSize: opts.size ?? 13,
            fontWeight: opts.weight ?? 500,
            fontFamily: 'Inter',
            fills: paintOf(opts.color ?? '#18181b'),
        });
        nodes.push(n);
        return n;
    };

    const app = box(null, 'frame', 'CMS — Desktop 1440', 0, 0, 1280, 760, { fill: '#f5f5f5', stroke: '#e5e7eb', radius: 12 });
    const sider = box(app.id, 'frame', 'Sider', 0, 0, 224, 760, { fill: '#001529' });
    box(sider.id, 'rect', 'Brand Mark', 20, 20, 28, 28, { fill: '#1677ff', radius: 6 });
    txt(sider.id, 'Brand', 'Midas CMS', 58, 24, 140, 20, { size: 15, weight: 650, color: '#ffffff' });
    ['Dashboard', 'Articles', 'Media Library', 'Categories', 'Authors', 'Settings'].forEach((item, i) => {
        const ry = 76 + i * 44;
        box(sider.id, 'rect', `Nav ${item}`, 12, ry, 200, 36, { fill: i === 1 ? '#1677ff' : '#001529', radius: 6 });
        txt(sider.id, `Nav Label ${item}`, item, 26, ry + 9, 170, 18, { size: 13, weight: i === 1 ? 600 : 400, color: i === 1 ? '#ffffff' : '#a6adb4' });
    });

    const header = box(app.id, 'frame', 'Header', 224, 0, 1056, 60, { fill: '#ffffff', stroke: '#e5e7eb' });
    txt(header.id, 'Breadcrumb', 'Content  /  Articles', 28, 20, 260, 20, { size: 14, weight: 600, color: '#18181b' });
    box(header.id, 'rect', 'New Article Btn', 896, 14, 132, 32, { fill: '#1677ff', radius: 6 });
    txt(header.id, 'New Article Label', '+ New Article', 916, 21, 96, 18, { size: 12.5, weight: 600, color: '#ffffff' });

    const kpis = [
        ['Total Articles', '1,284', '+12%', '#1677ff'],
        ['Published', '1,042', '+8%', '#52c41a'],
        ['In Review', '186', '-3%', '#faad14'],
        ['Drafts', '56', '+4%', '#722ed1'],
    ];
    kpis.forEach(([label, val, delta, accent], i) => {
        const kx = 252 + i * 256;
        const card = box(app.id, 'frame', `KPI — ${label}`, kx, 88, 236, 108, { fill: '#ffffff', stroke: '#e5e7eb', radius: 8 });
        box(card.id, 'rect', 'Accent Bar', 0, 0, 236, 4, { fill: accent });
        txt(card.id, 'KPI Label', label, 20, 22, 160, 16, { size: 12, weight: 500, color: '#71717a' });
        txt(card.id, 'KPI Value', val, 20, 48, 160, 32, { size: 26, weight: 700, color: '#18181b' });
        txt(card.id, 'KPI Delta', delta, 178, 56, 42, 18, { size: 12, weight: 600, color: accent });
    });

    const table = box(app.id, 'frame', 'Articles Table', 252, 220, 1004, 508, { fill: '#ffffff', stroke: '#e5e7eb', radius: 8 });
    box(table.id, 'rect', 'Table Head', 0, 0, 1004, 48, { fill: '#fafafa', stroke: '#e5e7eb' });
    txt(table.id, 'Col Title', 'Title', 24, 15, 360, 18, { size: 12, weight: 600, color: '#52525b' });
    txt(table.id, 'Col Author', 'Author', 460, 15, 160, 18, { size: 12, weight: 600, color: '#52525b' });
    txt(table.id, 'Col Status', 'Status', 660, 15, 120, 18, { size: 12, weight: 600, color: '#52525b' });
    txt(table.id, 'Col Updated', 'Updated', 830, 15, 140, 18, { size: 12, weight: 600, color: '#52525b' });

    const rows = [
        ['Design Systems at Scale with Variables', 'Alya Pratama', 'Published', '#52c41a', '2 mins ago'],
        ['Migrating Canvas Engines to Rust wgpu', 'Bima Santoso', 'Published', '#52c41a', '1 hour ago'],
        ['Accessibility Contrast with APCA Guide', 'Citra Wijaya', 'Review', '#faad14', '3 hours ago'],
        ['Content Slots & Component Governance', 'Dimas Nugroho', 'Published', '#52c41a', 'Yesterday'],
        ['Release Notes: Midas v2.4 Preview', 'Eka Putri', 'Draft', '#8c8c8c', '2 days ago'],
        ['Dark Mode Token Architecture', 'Farhan Ali', 'Published', '#52c41a', '3 days ago'],
        ['Boolean Geometry Without Path Drift', 'Gita Sari', 'Review', '#faad14', '4 days ago'],
    ];
    rows.forEach(([title, author, status, color, updated], i) => {
        const ry = 48 + i * 62;
        box(table.id, 'rect', `Row ${i + 1}`, 0, ry, 1004, 62, { fill: i % 2 ? '#fcfcfd' : '#ffffff', stroke: '#f0f0f0' });
        txt(table.id, `Title ${i + 1}`, title, 24, ry + 22, 410, 18, { size: 13.5, weight: 500, color: '#18181b' });
        txt(table.id, `Author ${i + 1}`, author, 460, ry + 22, 170, 18, { size: 13, weight: 400, color: '#52525b' });
        box(table.id, 'rect', `Badge ${i + 1}`, 660, ry + 19, 84, 24, { fill: color, radius: 12 });
        txt(table.id, `Badge Text ${i + 1}`, status, 674, ry + 23, 64, 16, { size: 11, weight: 600, color: '#ffffff' });
        txt(table.id, `Updated ${i + 1}`, updated, 830, ry + 22, 140, 18, { size: 12.5, weight: 400, color: '#71717a' });
    });

    const page = { id: uid(), name: 'Articles CMS', bg: '#e5e7eb', nodes };
    return {
        format: 'midas',
        version: 1,
        name: 'Playground — CMS Dashboard (Design System)',
        pageId: page.id,
        pages: [page],
        tokens: defaultTokens(),
        assets: {},
        variables: { collections: [], items: [] },
    };
}
