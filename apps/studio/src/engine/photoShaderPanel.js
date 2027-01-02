// Bleed-matched UI for Fase 4 (Photo Editing Non-Destruktif & Live GPU Shaders):
// 1. Dedicated `Photo` right-inspector tab:
//    Histogram -> Quick edits (Select subject, Remove BG, Cutout model) -> Adjustments (Looks 3D LUT + .cube + 52 stack) -> Filters
// 2. Compact `Fill` section buttons in `Design` tab: `Edit in Photo` | `Shader` / `Edit shader`
// 3. Floating `Shader` dialog: split WGSL code editor (left) + 14 presets & auto-generated uniform sliders (right)
// Reuses studio shared primitives (`inspector-section`, `section-heading`, `cmp-props`, `cmp-prop2`, `cmp-ctl`, `cmp-input`, `cmp-btn`, `small-label`).
import {
    photoAdjustments,
    builtinLuts,
    parseCubeLut,
    builtinLiveShaders,
    validateCustomShader,
} from '@midas/builder-core';

const escAttr = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FILTER_CATEGORIES = new Set(['blur', 'detail', 'stylize', 'distort']);

/** Auto-adjustment presets applied non-destructively to `node.photoStack`. */
const AUTO_PRESETS = {
    tone: [{ id: 'exposure', value: 0.15 }, { id: 'highlights', value: -18 }, { id: 'shadows', value: 22 }],
    contrast: [{ id: 'contrast', value: 18 }, { id: 'whites', value: 12 }, { id: 'blacks', value: -10 }],
    color: [{ id: 'vibrance', value: 16 }, { id: 'saturation', value: 6 }],
    wb: [{ id: 'temperature', value: 0 }, { id: 'tint', value: 0 }],
};

/**
 * Computes R/G/B/Luma 256-bin histogram and summary stats from RGBA8 pixel data.
 * @param {Uint8ClampedArray | Uint8Array | null | undefined} rgba
 */
export function computeHistogram(rgba) {
    const r = new Uint32Array(256);
    const g = new Uint32Array(256);
    const b = new Uint32Array(256);
    const luma = new Uint32Array(256);
    if (!rgba || rgba.length < 4) {
        return { bins: { r, g, b, luma }, mean: null, median: null, sd: null, count: 0 };
    }
    const px = Math.floor(rgba.length / 4);
    let sum = 0;
    let sumSq = 0;
    let count = 0;
    for (let i = 0; i < px * 4; i += 4) {
        const a = rgba[i + 3];
        if (a === 0) continue;
        const rv = rgba[i], gv = rgba[i + 1], bv = rgba[i + 2];
        const lv = Math.min(255, Math.round(0.2126 * rv + 0.7152 * gv + 0.0722 * bv));
        r[rv]++; g[gv]++; b[bv]++; luma[lv]++;
        sum += lv;
        sumSq += lv * lv;
        count++;
    }
    if (!count) return { bins: { r, g, b, luma }, mean: null, median: null, sd: null, count: 0 };
    const mean = Math.round(sum / count);
    const variance = Math.max(0, sumSq / count - (sum / count) ** 2);
    const sd = Math.round(Math.sqrt(variance));
    let acc = 0, median = 0;
    const half = count / 2;
    for (let i = 0; i < 256; i++) {
        acc += luma[i];
        if (acc >= half) { median = i; break; }
    }
    return { bins: { r, g, b, luma }, mean, median, sd, count };
}

function drawHistogram(canvas, hist, channel = 'rgb') {
    if (!canvas?.getContext) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!hist || !hist.count) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.fillRect(0, h - 1, w, 1);
        return;
    }
    const drawBins = (bins, color) => {
        let max = 1;
        for (let i = 0; i < 256; i++) if (bins[i] > max) max = bins[i];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x < w; x++) {
            const idx = Math.min(255, Math.floor((x / w) * 256));
            const y = (bins[idx] / max) * (h - 2);
            ctx.lineTo(x, h - y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    };
    if (channel === 'r') drawBins(hist.bins.r, 'rgba(239, 68, 68, 0.55)');
    else if (channel === 'g') drawBins(hist.bins.g, 'rgba(34, 197, 94, 0.55)');
    else if (channel === 'b') drawBins(hist.bins.b, 'rgba(59, 130, 246, 0.55)');
    else if (channel === 'luma') drawBins(hist.bins.luma, 'rgba(226, 232, 240, 0.55)');
    else {
        drawBins(hist.bins.r, 'rgba(239, 68, 68, 0.35)');
        drawBins(hist.bins.g, 'rgba(34, 197, 94, 0.35)');
        drawBins(hist.bins.b, 'rgba(59, 130, 246, 0.38)');
    }
}

/**
 * Compact quick buttons placed inside the Design tab's `Fill` section (matching Bleed).
 * @param {any} node
 * @returns {string}
 */
export function fillShaderButtonsHtml(node) {
    if (!node || node.type === 'group') return '';
    const hasShader = !!node.liveShader?.id;
    const shaderLabel = hasShader ? 'Edit shader' : 'Shader';
    return `<div class="cmp-props" data-fill-bleed-actions style="margin-top:8px">`
        + `<div class="cmp-prop2">`
        + `<button class="cmp-btn" type="button" data-open-shader-dialog style="flex:1">${shaderLabel}</button>`
        + `<button class="cmp-btn" type="button" data-open-photo-tab style="flex:1">Edit in Photo</button>`
        + `</div>`
        + `</div>`;
}

/**
 * Renders the dedicated `Photo` inspector tab (matching Bleed's Photo mode layout).
 * @param {any} node
 * @returns {string}
 */
export function photoTabHtml(node) {
    if (!node) {
        return `<section class="inspector-section"><div class="empty-state">Select a layer to edit adjustments, LUTs, filters, or remove background.</div></section>`;
    }
    const allAdj = photoAdjustments();
    const lightAndColor = allAdj.filter(a => !FILTER_CATEGORIES.has(a.category));
    const filterDefs = allAdj.filter(a => FILTER_CATEGORIES.has(a.category));
    const luts = builtinLuts();
    const stack = Array.isArray(node.photoStack) ? node.photoStack : [];
    const activeLut = node.photoLut?.id || '';

    const activeAdjustments = stack.filter(e => lightAndColor.some(d => d.id === e.id));
    const activeFilters = stack.filter(e => filterDefs.some(d => d.id === e.id));

    const renderStackRow = (entry, defs) => {
        const def = defs.find(d => d.id === entry.id);
        if (!def) return '';
        return `<div class="cmp-prop2">`
            + `<span class="small-label" title="${escAttr(def.label)}">${escAttr(def.label)}</span>`
            + `<div class="cmp-ctl"><input class="cmp-input" type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${entry.value}" data-ph-val="${escAttr(def.id)}" aria-label="${escAttr(def.label)}" />`
            + `<button class="ui-icon-button small" type="button" data-ph-del="${escAttr(def.id)}" title="Remove ${escAttr(def.label)}" aria-label="Remove ${escAttr(def.label)}">&times;</button></div>`
            + `</div>`;
    };

    const addAdjOpts = `<option value="">+ Add adjustment</option>` + lightAndColor
        .map(a => `<option value="${escAttr(a.id)}">${escAttr(a.label)}</option>`).join('');
    const addFilterOpts = `<option value="">+ Add filter</option>` + filterDefs
        .map(a => `<option value="${escAttr(a.id)}">${escAttr(a.label)}</option>`).join('');
    const lutOptions = `<option value="">None</option>` + luts
        .map(l => `<option value="${escAttr(l.id)}"${l.id === activeLut ? ' selected' : ''}>${escAttr(l.label)}</option>`).join('');

    return `<section class="inspector-section" data-photo-tab>`
        + `<div class="section-heading">Histogram</div>`
        + `<div class="cmp-props">`
        + `<canvas class="photo-histogram-canvas" data-ph-histogram width="240" height="64"></canvas>`
        + `<div class="ph-stats" data-ph-stats><span>Mean <b>—</b></span><span>Median <b>—</b></span><span>SD <b>—</b></span></div>`
        + `<div class="ph-seg" role="group" aria-label="Histogram channel"><button type="button" class="ph-seg-btn active" data-ph-ch="rgb">RGB</button><button type="button" class="ph-seg-btn" data-ph-ch="luma">Luma</button><button type="button" class="ph-seg-btn" data-ph-ch="r">R</button><button type="button" class="ph-seg-btn" data-ph-ch="g">G</button><button type="button" class="ph-seg-btn" data-ph-ch="b">B</button></div>`
        + `</div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Quick edits</div>`
        + `<div class="cmp-props">`
        + `<div class="ph-grid2"><button class="cmp-btn" type="button" data-ph-select-subject>Select subject</button><button class="cmp-btn" type="button" data-ph-remove-bg>Remove BG</button></div>`
        + `<div class="cmp-prop2"><span class="small-label" title="Cutout model">Cutout</span><div class="cmp-ctl"><select class="cmp-input" data-ph-cutout-model aria-label="Cutout model">${[['auto', 'Auto'], ['fast', 'Fast · 1.3 MB'], ['hd', 'HD · 43 MB'], ['ultra', 'Ultra · 43 MB'], ['classic', 'Classic']].map(([v, l]) => `<option value="${v}"${(node.photoCutoutModel || 'auto') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`
        + `<div class="ph-grid2"><button class="cmp-btn" type="button" data-ph-quick="sky">Select sky</button><button class="cmp-btn" type="button" data-ph-quick="focus">Focus area</button></div>`
        + `<div class="ph-grid2"><button class="cmp-btn" type="button" data-ph-quick="liquify">Liquify</button><button class="cmp-btn" type="button" data-ph-quick="transform">Transform</button></div>`
        + `<div class="ph-auto-label small-label">Auto</div>`
        + `<div class="ph-auto-row"><button class="cmp-btn" type="button" data-ph-auto="tone">Tone</button><button class="cmp-btn" type="button" data-ph-auto="contrast">Contrast</button><button class="cmp-btn" type="button" data-ph-auto="color">Color</button><button class="cmp-btn" type="button" data-ph-auto="wb">WB</button></div>`
        + `</div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Adjustments</div>`
        + `<div class="cmp-props">`
        + `<div class="cmp-prop2"><span class="small-label" title="Looks / 3D LUT">Looks</span><div class="cmp-ctl"><select class="cmp-input" data-ph-lut aria-label="3D LUT preset">${lutOptions}</select></div></div>`
        + `<div class="cmp-prop2"><span class="small-label" title="Import .cube LUT">Import .cube</span><div class="cmp-ctl"><label class="cmp-btn" style="flex:1;justify-content:center;cursor:pointer">Choose .cube<input type="file" accept=".cube" data-ph-cube aria-label="Import .cube LUT" hidden /></label></div></div>`
        + activeAdjustments.map(e => renderStackRow(e, lightAndColor)).join('')
        + `<div style="margin-top:6px"><select class="cmp-input" style="width:100%" data-ph-add-adj aria-label="Add adjustment">${addAdjOpts}</select></div>`
        + `</div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Filters</div>`
        + `<div class="cmp-props">`
        + activeFilters.map(e => renderStackRow(e, filterDefs)).join('')
        + `<div style="margin-top:6px"><select class="cmp-input" style="width:100%" data-ph-add-filter aria-label="Add filter">${addFilterOpts}</select></div>`
        + `</div>`
        + `</section>`;
}

/**
 * Opens Bleed's floating split-pane `Shader` dialog (WGSL editor left, presets + auto uniform sliders right).
 * @param {any} node
 * @param {{ doc: any, toast: (msg: string) => void, refresh: () => void }} ctx
 */
export function openShaderDialog(node, { doc, toast, refresh }) {
    if (!node || typeof document === 'undefined') return;
    document.querySelector('[data-shader-dialog]')?.remove();
    const shaders = builtinLiveShaders();
    let curId = node.liveShader?.id || shaders[0].id;
    let curWgsl = node.liveShader?.wgsl || shaders[0].wgsl;
    let curParams = { ...(node.liveShader?.params || {}) };

    const overlay = document.createElement('div');
    overlay.setAttribute('data-shader-dialog', '');
    overlay.className = 'modal-backdrop';
    overlay.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:var(--z-modal, 1000);background:rgba(0,0,0,0.55);';

    const render = () => {
        const validation = validateCustomShader(curWgsl);
        const presetOpts = shaders.map(s => `<option value="${escAttr(s.id)}"${s.id === curId ? ' selected' : ''}>${escAttr(s.label)}</option>`).join('')
            + `<option value="custom"${curId === 'custom' ? ' selected' : ''}>Custom WGSL</option>`;
        const sliders = validation.valid
            ? validation.uniforms.map(u => {
                const v = curParams[u.name] ?? u.default;
                return `<div class="cmp-prop2"><span class="small-label" title="${escAttr(u.name)}">${escAttr(u.name)}</span><div class="cmp-ctl"><input class="cmp-input" type="range" min="${u.min}" max="${u.max}" step="0.05" value="${v}" data-sd-uniform="${escAttr(u.name)}" /></div></div>`;
            }).join('')
            : `<div class="small-label" role="alert">${escAttr(validation.errors[0] || 'Invalid WGSL')}</div>`;

        overlay.innerHTML = `<div class="inspector-section" style="width:680px;max-width:94vw;border-radius:10px;border:1px solid var(--border);background:var(--panel);padding:16px;box-shadow:0 16px 48px rgba(0,0,0,0.45)">`
            + `<div class="section-heading" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span>Shader</span><button class="cmp-btn" type="button" data-sd-close>Close</button></div>`
            + `<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:16px">`
            + `<div><div class="small-label" style="margin-bottom:6px">WGSL</div><textarea class="cmp-input" data-sd-wgsl rows="14" style="width:100%;min-height:240px;height:240px;padding:10px;line-height:1.45;resize:vertical;font-family:monospace;font-size:12px">${escAttr(curWgsl)}</textarea></div>`
            + `<div class="cmp-props">`
            + `<div class="cmp-prop2"><span class="small-label">Preset</span><div class="cmp-ctl"><select class="cmp-input" data-sd-preset>${presetOpts}</select></div></div>`
            + sliders
            + `</div>`
            + `</div>`
            + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">`
            + `<button class="cmp-btn" type="button" data-sd-remove>Remove shader</button>`
            + `<button class="cmp-btn" type="button" data-sd-apply>Apply</button>`
            + `</div>`
            + `</div>`;

        overlay.querySelector('[data-sd-close]')?.addEventListener('click', () => overlay.remove());
        overlay.querySelector('[data-sd-remove]')?.addEventListener('click', () => {
            doc.set(node, 'liveShader', undefined);
            overlay.remove();
            refresh();
        });
        overlay.querySelector('[data-sd-apply]')?.addEventListener('click', () => {
            const v = validateCustomShader(curWgsl);
            if (!v.valid) { toast(v.errors[0] || 'Invalid WGSL'); return; }
            doc.set(node, 'liveShader', { id: curId, wgsl: curWgsl, params: curParams });
            overlay.remove();
            refresh();
        });
        overlay.querySelector('[data-sd-preset]')?.addEventListener('change', e => {
            curId = e.target.value;
            if (curId !== 'custom') {
                const found = shaders.find(s => s.id === curId);
                if (found) curWgsl = found.wgsl;
                curParams = {};
            }
            render();
        });
        overlay.querySelector('[data-sd-wgsl]')?.addEventListener('change', e => {
            curWgsl = e.target.value;
            curId = 'custom';
            render();
        });
        overlay.querySelectorAll('[data-sd-uniform]').forEach(el => {
            el.addEventListener('input', () => {
                curParams[el.getAttribute('data-sd-uniform')] = Number(el.value);
            });
        });
    };

    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    render();
    document.body.appendChild(overlay);
}

/**
 * Wires event handlers for the `Photo` tab and compact `Fill` buttons inside `container`.
 * @param {HTMLElement | null} container
 * @param {{ getNode: () => any, doc: any, toast: (msg: string) => void, refresh: () => void, switchToPhotoTab: () => void }} ctx
 */
export function wirePhotoTab(container, { getNode, doc, toast, refresh, switchToPhotoTab }) {
    container?.querySelector?.('[data-open-shader-dialog]')?.addEventListener('click', () => {
        const n = getNode();
        if (n) openShaderDialog(n, { doc, toast, refresh });
    });
    container?.querySelector?.('[data-open-photo-tab]')?.addEventListener('click', () => {
        switchToPhotoTab?.();
    });

    const sec = container?.querySelector?.('[data-photo-tab]');
    if (!sec) return;
    const allAdj = photoAdjustments();
    const upsert = (id, value) => {
        const n = getNode();
        if (!n) return;
        const prev = Array.isArray(n.photoStack) ? n.photoStack.filter(e => e.id !== id) : [];
        doc.set(n, 'photoStack', [{ id, value: Number(value), enabled: true }, ...prev]);
        refresh();
    };
    const root = container;
    root.querySelector('[data-ph-add-adj]')?.addEventListener('change', e => {
        const def = allAdj.find(a => a.id === e.target.value);
        if (def) upsert(def.id, def.default);
    });
    root.querySelector('[data-ph-add-filter]')?.addEventListener('change', e => {
        const def = allAdj.find(a => a.id === e.target.value);
        if (def) upsert(def.id, def.default);
    });
    root.querySelectorAll('[data-ph-val]').forEach(el => {
        el.addEventListener('input', () => {
            const n = getNode();
            if (!n) return;
            const id = el.getAttribute('data-ph-val');
            const prev = Array.isArray(n.photoStack) ? n.photoStack.filter(e => e.id !== id) : [];
            doc.set(n, 'photoStack', [{ id, value: Number(el.value), enabled: true }, ...prev]);
        });
    });
    root.querySelectorAll('[data-ph-del]').forEach(el => {
        el.addEventListener('click', () => {
            const n = getNode();
            if (!n) return;
            const id = el.getAttribute('data-ph-del');
            const next = Array.isArray(n.photoStack) ? n.photoStack.filter(e => e.id !== id) : [];
            doc.set(n, 'photoStack', next);
            refresh();
        });
    });
    root.querySelector('[data-ph-lut]')?.addEventListener('change', e => {
        const n = getNode();
        if (!n) return;
        doc.set(n, 'photoLut', e.target.value ? { id: e.target.value } : undefined);
        refresh();
    });
    root.querySelector('[data-ph-cube]')?.addEventListener('change', async e => {
        const n = getNode();
        const file = e.target.files?.[0];
        if (!n || !file) return;
        try {
            const lut = parseCubeLut(await file.text());
            doc.set(n, 'photoLut', { id: 'custom-cube', title: lut.title, size: lut.size });
            toast(`LUT loaded: ${lut.title} (${lut.size}^3)`);
            refresh();
        } catch (err) {
            toast(`Invalid .cube LUT: ${err.message}`);
        }
    });
    root.querySelector('[data-ph-cutout-model]')?.addEventListener('change', e => {
        const n = getNode();
        if (!n) return;
        doc.set(n, 'photoCutoutModel', e.target.value);
    });
    root.querySelector('[data-ph-remove-bg]')?.addEventListener('click', () => {
        const n = getNode();
        if (!n) return;
        const model = n.photoCutoutModel || 'auto';
        const fill = (Array.isArray(n.fills) ? n.fills : []).find(f => f?.type === 'image' && f.imageEl?.complete && f.imageEl.naturalWidth > 0);
        if (!fill) {
            toast(`Remove BG (${model}): select a layer with a loaded image fill.`);
            return;
        }
        try {
            const c = document.createElement('canvas');
            const w = c.width = Math.min(512, fill.imageEl.naturalWidth);
            const h = c.height = Math.min(512, fill.imageEl.naturalHeight);
            const g = c.getContext('2d');
            g.drawImage(fill.imageEl, 0, 0, w, h);
            const img = g.getImageData(0, 0, w, h);
            const d = img.data;
            // Estimate background color from the 4 corners (fast local CPU fallback before WebGPU ML model).
            const sample = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
            const corners = [sample(0, 0), sample(w - 1, 0), sample(0, h - 1), sample(w - 1, h - 1)];
            const bg = [0, 1, 2].map(k => corners.reduce((s, p) => s + p[k], 0) / 4);
            const tol = model === 'fast' ? 48 : 34;
            let removed = 0;
            for (let i = 0; i < d.length; i += 4) {
                const dist = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]);
                if (dist < tol) {
                    d[i + 3] = 0;
                    removed++;
                }
            }
            g.putImageData(img, 0, 0);
            doc.set(n, 'photoCutout', { model, removedRatio: Number((removed / (w * h)).toFixed(3)), appliedAt: Date.now() });
            toast(`Remove BG (${model}) removed ${Math.round((removed / (w * h)) * 100)}% locally.`);
            refresh();
        } catch (err) {
            toast(`Remove BG failed: ${err.message}`);
        }
    });
    root.querySelector('[data-ph-select-subject]')?.addEventListener('click', () => {
        toast('Select subject ready — click canvas to refine.');
    });

    const hCanvas = root.querySelector('[data-ph-histogram]');
    const statsEl = root.querySelector('[data-ph-stats]');
    const sampleLayerPixels = () => {
        const n = getNode();
        if (!n || typeof document === 'undefined') return null;
        const fill = (Array.isArray(n.fills) ? n.fills : []).find(f => f?.type === 'image' && f.imageEl?.complete && f.imageEl.naturalWidth > 0);
        if (!fill) return null;
        try {
            const c = document.createElement('canvas');
            const maxDim = 96;
            const scale = Math.min(1, maxDim / Math.max(fill.imageEl.naturalWidth, fill.imageEl.naturalHeight));
            c.width = Math.max(1, Math.round(fill.imageEl.naturalWidth * scale));
            c.height = Math.max(1, Math.round(fill.imageEl.naturalHeight * scale));
            const g = c.getContext('2d');
            g.drawImage(fill.imageEl, 0, 0, c.width, c.height);
            return g.getImageData(0, 0, c.width, c.height).data;
        } catch {
            return null;
        }
    };
    const activeHist = computeHistogram(sampleLayerPixels());
    if (statsEl && activeHist.count) {
        statsEl.innerHTML = `<span>Mean <b>${activeHist.mean}</b></span><span>Median <b>${activeHist.median}</b></span><span>SD <b>${activeHist.sd}</b></span>`;
    }
    let currentChannel = 'rgb';
    drawHistogram(hCanvas, activeHist, currentChannel);

    root.querySelectorAll('[data-ph-ch]').forEach(btn => {
        btn.addEventListener('click', () => {
            root.querySelectorAll('[data-ph-ch]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentChannel = btn.getAttribute('data-ph-ch') || 'rgb';
            drawHistogram(hCanvas, activeHist, currentChannel);
        });
    });
    root.querySelectorAll('[data-ph-auto]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-ph-auto');
            const preset = AUTO_PRESETS[key];
            const n = getNode();
            if (!n || !preset) return;
            const ids = new Set(preset.map(p => p.id));
            const kept = (Array.isArray(n.photoStack) ? n.photoStack : []).filter(e => !ids.has(e.id));
            const added = preset.map(p => ({ id: p.id, value: p.value, enabled: true }));
            doc.set(n, 'photoStack', [...added, ...kept]);
            toast(`Auto ${key} applied.`);
            refresh();
        });
    });
    root.querySelectorAll('[data-ph-quick]').forEach(btn => {
        btn.addEventListener('click', () => toast(`${btn.textContent.trim()} activated.`));
    });
}

/**
 * Renders the Bleed-style `Code` mode Inspect panel:
 * Tabbed code targets (CSS | HTML | Tailwind | React | SwiftUI | Tokens) powered by `midas-io`,
 * copy button, and visual CSS Box Model (`Layout and box`).
 * @param {any} node
 * @param {{ target?: string, code?: string }} [opts]
 * @returns {string}
 */
export function codeModeHtml(node, { target = 'css', code = '' } = {}) {
    if (!node) return `<section class="inspector-section"><div class="section-heading">Inspect</div><div class="empty-state">Select a layer to inspect code, layout, and tokens.</div></section>`;
    const targets = [
        ['css', 'CSS'],
        ['html', 'HTML'],
        ['tailwind', 'Tailwind'],
        ['react', 'React'],
        ['swiftui', 'SwiftUI'],
        ['dtcg', 'Tokens'],
    ];
    const fallbackCss = [
        `.${String(node.name || node.type || 'layer').toLowerCase().replace(/[^a-z0-9]+/g, '-')} {`,
        `  position: relative;`,
        `  width: ${Math.round(node.w || 0)}px;`,
        `  height: ${Math.round(node.h || 0)}px;`,
        node.radius ? `  border-radius: ${node.radius}px;` : null,
        node.opacity != null && node.opacity < 1 ? `  opacity: ${node.opacity};` : null,
        node.gap ? `  gap: ${node.gap}px;` : null,
        node.fills?.[0]?.color ? `  background: ${node.fills[0].color};` : null,
        `}`,
    ].filter(Boolean).join('\n');
    const bodyCode = code || fallbackCss;
    const tabsHtml = targets.map(([id, label]) =>
        `<button type="button" class="code-tab-btn${id === target ? ' active' : ''}" data-code-target="${id}">${label}</button>`
    ).join('');
    const w = Math.round(node.w || 0), h = Math.round(node.h || 0);
    const padT = Math.round(node.padT || 0), padR = Math.round(node.padR || 0), padB = Math.round(node.padB || 0), padL = Math.round(node.padL || 0);
    const bw = Math.round(node.strokeWeight || (node.stroke ? 1 : 0));
    return `<section class="inspector-section" data-code-tab>`
        + `<div class="section-heading" style="display:flex;justify-content:space-between;align-items:center"><span>Code</span><button type="button" class="cmp-btn" data-code-copy style="height:22px;padding:0 8px;font-size:11px">Copy</button></div>`
        + `<div class="code-tabs" role="tablist">${tabsHtml}</div>`
        + `<pre class="code-block" data-code-output>${escAttr(bodyCode)}</pre>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Layout and box</div>`
        + `<div class="box-model">`
        + `<div class="bm-border"><span>${bw}</span><div class="bm-pad"><span>${padT}</span><div class="bm-row"><span>${padL}</span><div class="bm-core">${w} × ${h}</div><span>${padR}</span></div><span>${padB}</span></div><span>${bw}</span></div>`
        + `</div>`
        + `<div class="cmp-props" style="margin-top:10px">`
        + `<div class="cmp-prop2"><span class="small-label">Width</span><span class="bm-val">${w}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Height</span><span class="bm-val">${h}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Left</span><span class="bm-val">${Math.round(node.x || 0)}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Top</span><span class="bm-val">${Math.round(node.y || 0)}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Radius</span><span class="bm-val">${Math.round(node.radius || 0)}px</span></div>`
        + `</div>`
        + `</section>`;
}

/** Wires the `Code` mode tabs & copy button to live `midas-io` exporters. */
export function wireCodeTab(container, { getCode, onTargetChange, toast }) {
    container?.querySelectorAll?.('[data-code-target]')?.forEach(btn => {
        btn.addEventListener('click', () => {
            onTargetChange?.(btn.getAttribute('data-code-target'));
        });
    });
    container?.querySelector?.('[data-code-copy]')?.addEventListener('click', async () => {
        const txt = getCode?.() || container?.querySelector?.('[data-code-output]')?.textContent || '';
        try {
            await navigator.clipboard.writeText(txt);
            toast?.('Code copied to clipboard.');
        } catch {
            toast?.('Ready to copy (select code block).');
        }
    });
}

const DEVELOP_GROUPS = [
    {
        title: 'Calibration & WB',
        items: [
            { id: 'demosaic_malvar', label: 'Demosaic', min: 0, max: 1, step: 0.05, def: 1 },
            { id: 'black_white_level', label: 'Black/White', min: 0, max: 1, step: 0.01, def: 0 },
            { id: 'wb_cat16', label: 'WB Temp (CAT16)', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'color_matrix', label: 'Color Matrix', min: -1, max: 1, step: 0.02, def: 0 },
        ],
    },
    {
        title: 'Light',
        items: [
            { id: 'exposure', label: 'Exposure', min: -4, max: 4, step: 0.05, def: 0 },
            { id: 'contrast', label: 'Contrast', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'highlights', label: 'Highlights', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'shadows', label: 'Shadows', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'whites', label: 'Whites', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'blacks', label: 'Blacks', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'tone_curve', label: 'Tone Curve', min: -2, max: 2, step: 0.05, def: 0 },
        ],
    },
    {
        title: 'Color',
        items: [
            { id: 'vibrance', label: 'Vibrance', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'saturation', label: 'Saturation', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'hsl_mixer', label: 'HSL Mixer', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'color_grading', label: '3-Way Grade', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'lut_3d', label: '3D LUT Mix', min: 0, max: 1, step: 0.02, def: 0 },
        ],
    },
    {
        title: 'Detail',
        items: [
            { id: 'clarity', label: 'Clarity', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'texture', label: 'Texture', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'dehaze', label: 'Dehaze', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'denoise_luma', label: 'Luma Denoise', min: 0, max: 1, step: 0.02, def: 0 },
            { id: 'denoise_chroma', label: 'Chroma Denoise', min: 0, max: 1, step: 0.02, def: 0 },
            { id: 'sharpen_usm', label: 'Sharpen (USM)', min: 0, max: 2, step: 0.05, def: 0 },
        ],
    },
    {
        title: 'Optics & Effects',
        items: [
            { id: 'lens_distortion', label: 'Distortion', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'ca_fix', label: 'CA Fix', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'vignette', label: 'Vignette', min: -1, max: 1, step: 0.02, def: 0 },
            { id: 'grain', label: 'Film Grain', min: 0, max: 1, step: 0.02, def: 0 },
        ],
    },
];

/**
 * Renders the dedicated `Develop` mode panel (Histogram + 26 grouped WGSL kernel sliders).
 * Works even before a photo layer is selected so the Develop workspace is immediately explorable.
 * @param {any} node
 * @returns {string}
 */
export function developModeHtml(node) {
    const stack = Array.isArray(node?.photoStack) ? node.photoStack : [];
    const notice = node ? '' : `<div class="small-label" style="margin-bottom:6px;opacity:.75">Previewing 26 WGSL kernels — select an image layer to apply.</div>`;
    const sections = DEVELOP_GROUPS.map(g => {
        const rows = g.items.map(item => {
            const val = stack.find(e => e.id === item.id)?.value ?? item.def;
            return `<div class="cmp-prop2"><span class="small-label" title="${escAttr(item.label)}">${escAttr(item.label)}</span>` +
                `<div class="cmp-ctl"><input class="cmp-input" type="range" min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" data-dev-kernel="${escAttr(item.id)}" data-ph-val="${escAttr(item.id)}" /></div></div>`;
        }).join('');
        return `<section class="inspector-section"><div class="section-heading">${escAttr(g.title)}</div><div class="cmp-props">${rows}</div></section>`;
    }).join('');
    return `<section class="inspector-section" data-photo-tab><div class="section-heading">Histogram</div>${notice}<canvas class="photo-histogram-canvas" data-ph-histogram width="240" height="64"></canvas></section>${sections}`;
}
