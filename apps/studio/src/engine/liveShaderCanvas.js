// Real-time procedural shader renderer for Midas `node.liveShader` fills.
// Matches Bleed's 8 showcase shaders (mesh-gradient, aurora, liquid-metal, grain-gradient,
// halftone, chromatic-glass, god-rays, paper-texture) plus Midas builtinLiveShaders() IDs.

const _cache = new Map(); // nodeId -> { canvas, ctx, img, w, h, lastTime, sig }

function fract(x) { return x - Math.floor(x); }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
}
function hash2(x, y) {
    return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
}
function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    return mix(
        mix(hash2(ix, iy), hash2(ix + 1, iy), ux),
        mix(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), ux),
        uy,
    );
}
function fbm(x, y) {
    let v = 0, a = 0.5;
    for (let i = 0; i < 4; i++) {
        v += a * vnoise(x, y);
        x = x * 2.03 + 11.7;
        y = y * 2.03 + 7.3;
        a *= 0.5;
    }
    return v;
}

function evalShaderPixel(id, u, v, t, speed, scale, intensity) {
    const ts = t * speed;
    switch (id) {
        case 'mesh-gradient':
        case 'mesh_gradient': {
            const p1x = 0.25 + 0.12 * Math.sin(ts * 0.7), p1y = 0.35 + 0.12 * Math.cos(ts * 0.5);
            const p2x = 0.78 + 0.1 * Math.cos(ts * 0.6), p2y = 0.28 + 0.1 * Math.sin(ts * 0.8);
            const p3x = 0.55 + 0.15 * Math.sin(ts * 0.4 + 2), p3y = 0.78 + 0.08 * Math.cos(ts * 0.7);
            const w1 = Math.exp(-((u - p1x) ** 2 + (v - p1y) ** 2) * 3.8);
            const w2 = Math.exp(-((u - p2x) ** 2 + (v - p2y) ** 2) * 3.6);
            const w3 = Math.exp(-((u - p3x) ** 2 + (v - p3y) ** 2) * 3.2);
            return [
                clamp(0.16 + w1 * 0.82 + w2 * 0.45 + w3 * 0.18, 0, 1),
                clamp(0.08 + w1 * 0.16 + w2 * 0.36 + w3 * 0.10, 0, 1),
                clamp(0.14 + w1 * 0.14 + w2 * 0.22 + w3 * 0.62, 0, 1),
            ];
        }
        case 'aurora': {
            const wave = Math.sin(u * 4.2 + ts * 0.9) * 0.16 + Math.sin(u * 9.0 - ts * 0.6) * 0.06;
            const band = Math.exp(-(((v - (0.48 + wave)) * 3.8) ** 2));
            const band2 = Math.exp(-(((v - (0.34 - wave * 0.7)) * 4.5) ** 2));
            return [
                clamp(0.04 + band2 * 0.14 + band * 0.18, 0, 1),
                clamp(0.06 + band * 0.72 + band2 * 0.28, 0, 1),
                clamp(0.14 + band * 0.46 + band2 * 0.58, 0, 1),
            ];
        }
        case 'liquid-metal':
        case 'liquid-marble':
        case 'liquid_metal': {
            const nx = fbm(u * 3.5 + ts * 0.18, v * 3.5 - ts * 0.12);
            const ny = fbm(u * 3.5 - ts * 0.14 + 4.1, v * 3.5 + ts * 0.16 + 1.9);
            const m = Math.sin((u + nx * 1.4) * 14.0 + (v + ny * 1.4) * 9.0 + ts * 0.6);
            const hi = smoothstep(-0.15, 0.25, m);
            const sheen = smoothstep(0.6, 0.95, Math.abs(m));
            return [
                clamp(0.08 + hi * 0.82 + sheen * 0.12, 0, 1),
                clamp(0.11 + hi * 0.80 + sheen * 0.08, 0, 1),
                clamp(0.18 + hi * 0.78 + sheen * 0.04, 0, 1),
            ];
        }
        case 'grain-gradient':
        case 'grain_gradient':
        case 'grainy-glow': {
            const tdiag = clamp(u * 0.65 + v * 0.65 - 0.15 + Math.sin(ts * 0.5) * 0.06, 0, 1);
            const n = (hash2(Math.floor(u * 160), Math.floor(v * 120)) - 0.5) * 0.18 * (0.5 + intensity * 0.7);
            const red = smoothstep(0.15, 0.55, tdiag) * (1 - smoothstep(0.65, 1.0, tdiag));
            const topBlue = 1 - smoothstep(0.0, 0.55, tdiag);
            const botCream = smoothstep(0.62, 1.0, tdiag);
            return [
                clamp(0.14 * topBlue + 0.88 * red + 0.96 * botCream + n, 0, 1),
                clamp(0.11 * topBlue + 0.16 * red + 0.92 * botCream + n, 0, 1),
                clamp(0.26 * topBlue + 0.22 * red + 0.88 * botCream + n, 0, 1),
            ];
        }
        case 'halftone': {
            const cells = Math.max(8, Math.round(scale * 4));
            const fx = fract(u * cells) - 0.5;
            const fy = fract(v * (cells * 0.75)) - 0.5;
            const density = clamp((u * 0.75 + v * 0.65 - 0.15) * 0.88 + Math.sin(ts * 0.8 + u * 2) * 0.05, 0.04, 0.68);
            return Math.hypot(fx, fy) < density ? [0.05, 0.05, 0.06] : [0.95, 0.94, 0.91];
        }
        case 'chromatic-glass':
        case 'chromatic-waves':
        case 'chromatic_glass': {
            const rib = Math.sin(u * 42.0 + ts * 1.1) * 0.5 + 0.5;
            const edge = Math.pow(rib, 2.2);
            const sweep = Math.sin(v * Math.PI + ts * 0.35) * 0.5 + 0.5;
            return [
                clamp(0.18 + edge * 0.68 + sweep * 0.12, 0, 1),
                clamp(0.08 + edge * 0.26 + (1 - u) * 0.1, 0, 1),
                clamp(0.18 + edge * 0.42 + u * 0.22, 0, 1),
            ];
        }
        case 'god-rays':
        case 'god_rays': {
            const dx = u - 0.52, dy = v + 0.18;
            const ang = Math.atan2(dy, dx);
            const rays = Math.pow(Math.max(0, Math.sin(ang * 14.0 + ts * 0.35) * 0.5 + 0.5), 3.0);
            const rays2 = Math.pow(Math.max(0, Math.sin(ang * 23.0 - ts * 0.25) * 0.5 + 0.5), 4.0);
            const falloff = clamp(1.0 - Math.hypot(dx, dy) * 0.68, 0, 1);
            const vsum = clamp(0.16 + (rays * 0.48 + rays2 * 0.3) * falloff, 0, 1);
            return [vsum, vsum * 0.97, vsum * 0.89];
        }
        case 'paper-texture':
        case 'paper_texture': {
            const n1 = fbm(u * 10.0, v * 10.0);
            const n2 = fbm(u * 26.0 + 5.2, v * 26.0 + 1.8);
            const fiber = hash2(Math.floor(u * 120), Math.floor(v * 120)) * 0.05;
            const base = clamp(0.76 + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.12 + fiber, 0, 1);
            return [base, base * 0.98, base * 0.92];
        }
        default: {
            const w = Math.sin(u * scale + ts) * 0.5 + 0.5;
            return [clamp(0.12 + w * 0.6, 0, 1), clamp(0.18 + v * 0.5, 0, 1), clamp(0.4 + (1 - w) * 0.5, 0, 1)];
        }
    }
}

function getShaderCanvas(node, timeSec) {
    const sh = node.liveShader;
    if (!sh?.id) return null;
    let entry = _cache.get(node.id);
    const w = 160, h = 120;
    if (!entry) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        entry = { canvas, ctx, img: ctx.createImageData(w, h), w, h, lastTime: -999, sig: '' };
        _cache.set(node.id, entry);
    }
    const speed = Number(sh.params?.speed ?? 1);
    const scale = Number(sh.params?.scale ?? 4);
    const intensity = Number(sh.params?.intensity ?? 0.7);
    const sig = `${sh.id}|${speed}|${scale}|${intensity}`;
    if (entry.sig === sig && Math.abs(timeSec - entry.lastTime) < 0.04) return entry.canvas;
    entry.sig = sig;
    entry.lastTime = timeSec;
    const data = entry.img.data;
    for (let y = 0; y < h; y++) {
        const v = y / (h - 1);
        for (let x = 0; x < w; x++) {
            const u = x / (w - 1);
            const [r, g, b] = evalShaderPixel(sh.id, u, v, timeSec, speed, scale, intensity);
            const i = (y * w + x) * 4;
            data[i] = Math.round(clamp(r, 0, 1) * 255);
            data[i + 1] = Math.round(clamp(g, 0, 1) * 255);
            data[i + 2] = Math.round(clamp(b, 0, 1) * 255);
            data[i + 3] = 255;
        }
    }
    entry.ctx.putImageData(entry.img, 0, 0);
    return entry.canvas;
}

function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

/**
 * Draw all `liveShader` nodes from `scene` onto the 2D overlay context.
 * Returns true if at least one `liveShader` node exists on the page.
 */
export function drawLiveShaderScene(ctx, scene, worldToScreen, zoom, viewW, viewH, timeSec) {
    if (!ctx || !scene) return false;
    let found = false;
    for (const s of scene) {
        const n = s?.node;
        if (!n?.liveShader?.id || n.visible === false) continue;
        found = true;
        const p = worldToScreen(s.box.x, s.box.y);
        const sw = s.box.w * zoom;
        const sh = s.box.h * zoom;
        if (p.x + sw < 0 || p.y + sh < 0 || p.x > viewW || p.y > viewH) continue;
        const sc = getShaderCanvas(n, timeSec);
        if (!sc) continue;
        const sr = (typeof n.radius === 'number' ? n.radius : 0) * zoom;
        ctx.save();
        roundRectPath(ctx, p.x, p.y, sw, sh, sr);
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sc, p.x, p.y, sw, sh);
        ctx.restore();
    }
    return found;
}
