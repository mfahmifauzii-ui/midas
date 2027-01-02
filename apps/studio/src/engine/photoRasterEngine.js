// Real HTML5 Canvas2D raster engine for Photo tools:
// - Soft/hard radial Brush & Eraser strokes (size, opacity, hardness, color)
// - Liquify pixel displacement warp (soft radial falloff on ImageData)
// - Refine Edge matte feathering & alpha contrast pass

const layerCanvases = new Map();

export function getRasterCanvas(node) {
    if (!node?.id) return null;
    const w = Math.max(16, Math.round(node.w || 256));
    const h = Math.max(16, Math.round(node.h || 256));
    let entry = layerCanvases.get(node.id);
    if (!entry || entry.canvas.width !== w || entry.canvas.height !== h) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        entry = { canvas, ctx, dirty: false };
        if (node.rasterDataUrl) {
            const img = new Image();
            img.onload = () => { ctx.drawImage(img, 0, 0, w, h); };
            img.src = node.rasterDataUrl;
        }
        layerCanvases.set(node.id, entry);
    }
    return entry;
}

export function clearRasterCanvas(nodeId) {
    layerCanvases.delete(nodeId);
}

/**
 * Stamps a soft or hard brush dab onto the node's raster canvas.
 */
export function stampBrushDab(node, lx, ly, opts = {}) {
    const entry = getRasterCanvas(node);
    if (!entry) return false;
    const { ctx } = entry;
    const size = Math.max(2, Number(opts.size ?? 24));
    const opacity = Math.max(0.02, Math.min(1, Number(opts.opacity ?? 100) / 100));
    const hardness = Math.max(0, Math.min(1, Number(opts.hardness ?? 80) / 100));
    const color = opts.color || '#1677ff';
    const erase = !!opts.erase;
    const r = size / 2;

    ctx.save();
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.globalAlpha = opacity;
    if (hardness >= 0.96) {
        ctx.fillStyle = erase ? '#000' : color;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const grad = ctx.createRadialGradient(lx, ly, r * hardness * 0.9, lx, ly, r);
        if (erase) {
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
        } else {
            grad.addColorStop(0, color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    entry.dirty = true;
    return true;
}

/**
 * Applies a real pixel push (Liquify) displacement over the node's raster ImageData.
 */
export function applyLiquifyPush(node, lx, ly, dx, dy, radius = 40, strength = 0.5) {
    const entry = getRasterCanvas(node);
    if (!entry) return false;
    const { ctx, canvas } = entry;
    const w = canvas.width, h = canvas.height;
    const r = Math.max(6, Math.round(radius));
    const x0 = Math.max(0, Math.floor(lx - r)), y0 = Math.max(0, Math.floor(ly - r));
    const x1 = Math.min(w, Math.ceil(lx + r)), y1 = Math.min(h, Math.ceil(ly + r));
    const bw = x1 - x0, bh = y1 - y0;
    if (bw <= 2 || bh <= 2) return false;

    const src = ctx.getImageData(x0, y0, bw, bh);
    const dst = ctx.createImageData(bw, bh);
    const s = src.data, d = dst.data;
    const r2 = r * r;
    const kStr = Math.max(0.05, Math.min(1, strength));

    for (let y = 0; y < bh; y++) {
        const wy = y0 + y - ly;
        for (let x = 0; x < bw; x++) {
            const wx = x0 + x - lx;
            const dist2 = wx * wx + wy * wy;
            let sx = x, sy = y;
            if (dist2 < r2) {
                const falloff = (1 - Math.sqrt(dist2) / r);
                const weight = falloff * falloff * kStr;
                sx = Math.max(0, Math.min(bw - 1, Math.round(x - dx * weight)));
                sy = Math.max(0, Math.min(bh - 1, Math.round(y - dy * weight)));
            }
            const si = (sy * bw + sx) * 4;
            const di = (y * bw + x) * 4;
            d[di] = s[si];
            d[di + 1] = s[si + 1];
            d[di + 2] = s[si + 2];
            d[di + 3] = s[si + 3];
        }
    }
    ctx.putImageData(dst, x0, y0);
    entry.dirty = true;
    return true;
}

/**
 * Applies a real alpha edge feather & contrast matte pass (Refine Edge) to the raster canvas.
 */
export function applyRefineEdgeMatte(node, { radius = 2, feather = 1, contrast = 10 } = {}) {
    const entry = getRasterCanvas(node);
    if (!entry) return false;
    const { ctx, canvas } = entry;
    const w = canvas.width, h = canvas.height;
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const copy = new Uint8ClampedArray(d);
    const rad = Math.max(0, Math.min(6, Math.round(radius + feather * 0.5)));
    const con = 1 + Number(contrast || 0) / 100;

    if (rad > 0) {
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                let sum = 0, cnt = 0;
                for (let oy = -rad; oy <= rad; oy++) {
                    const ny = y + oy;
                    if (ny < 0 || ny >= h) continue;
                    for (let ox = -rad; ox <= rad; ox++) {
                        const nx = x + ox;
                        if (nx < 0 || nx >= w) continue;
                        sum += copy[(ny * w + nx) * 4 + 3];
                        cnt++;
                    }
                }
                const avg = cnt > 0 ? sum / cnt : copy[(y * w + x) * 4 + 3];
                const adjusted = Math.max(0, Math.min(255, Math.round((avg - 127.5) * con + 127.5)));
                d[(y * w + x) * 4 + 3] = adjusted;
            }
        }
        ctx.putImageData(img, 0, 0);
        entry.dirty = true;
    }
    return true;
}

/**
 * Flushes a dirty raster canvas back onto `node.rasterDataUrl`.
 */
export function commitRasterToNode(node, doc) {
    if (!node?.id) return null;
    const entry = layerCanvases.get(node.id);
    if (!entry || !entry.dirty) return node.rasterDataUrl || null;
    const url = entry.canvas.toDataURL('image/png');
    entry.dirty = false;
    if (doc?.set) doc.set(node, 'rasterDataUrl', url);
    else node.rasterDataUrl = url;
    return url;
}

/**
 * Draws all cached raster layers onto the `#overlay` 2D context.
 */
export function drawRasterLayersOverlay(ctx, scene, worldToScreen, zoom) {
    let drew = false;
    for (const s of scene || []) {
        const n = s?.node;
        if (!n || n.visible === false) continue;
        const entry = layerCanvases.get(n.id);
        if (!entry) continue;
        const p0 = worldToScreen(s.box.x, s.box.y);
        ctx.save();
        ctx.globalAlpha = n.opacity ?? 1;
        ctx.drawImage(entry.canvas, p0.x, p0.y, s.box.w * zoom, s.box.h * zoom);
        ctx.restore();
        drew = true;
    }
    return drew;
}
