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
import { icon } from './uiIcons.js';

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

const _histImgCache = new Map();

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
    const isLight = typeof document !== 'undefined' && document.documentElement?.dataset?.theme === 'light';
    const drawBins = (bins, max, color) => {
        // Widen isolated 1-bin spikes slightly so solid-color layers display crisp, readable peaks like Bleed.
        const smoothed = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const v = bins[i] || 0;
            if (!v) continue;
            smoothed[i] = Math.max(smoothed[i], v);
            if (i > 0) smoothed[i - 1] = Math.max(smoothed[i - 1], v * 0.55);
            if (i < 255) smoothed[i + 1] = Math.max(smoothed[i + 1], v * 0.55);
        }
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x < w; x++) {
            const idx = Math.min(255, Math.floor((x / w) * 256));
            const raw = smoothed[idx] || 0;
            const y = raw > 0 ? Math.max(2, (raw / max) * (h - 6)) : 0;
            ctx.lineTo(x, h - y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    };
    const peakOf = bins => {
        let max = 1;
        for (let i = 0; i < 256; i++) if (bins[i] > max) max = bins[i];
        return max;
    };
    ctx.save();
    if (channel === 'r') drawBins(hist.bins.r, peakOf(hist.bins.r), 'rgb(255 72 72 / 0.55)');
    else if (channel === 'g') drawBins(hist.bins.g, peakOf(hist.bins.g), 'rgb(64 200 104 / 0.55)');
    else if (channel === 'b') drawBins(hist.bins.b, peakOf(hist.bins.b), 'rgb(76 116 255 / 0.55)');
    else if (channel === 'luma') drawBins(hist.bins.luma, peakOf(hist.bins.luma), isLight ? 'rgb(60 60 66 / 0.45)' : 'rgb(226 232 240 / 0.55)');
    else {
        const peak = Math.max(peakOf(hist.bins.r), peakOf(hist.bins.g), peakOf(hist.bins.b));
        ctx.globalCompositeOperation = isLight ? 'multiply' : 'screen';
        drawBins(hist.bins.r, peak, 'rgb(255 72 72 / 0.55)');
        drawBins(hist.bins.g, peak, 'rgb(64 200 104 / 0.55)');
        drawBins(hist.bins.b, peak, 'rgb(76 116 255 / 0.55)');
    }
    ctx.restore();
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
 * Shared Bleed exact slider row (`.bd-dev-row` + `.bd-slider`).
 */
export function bdSliderRow({ id, label, min = 0, max = 100, step = 1, val = 0, bipolar = true, colorTrack = null, suffix = '', dataAttr = '', removable = false }) {
    const num = Number(val ?? 0);
    const span = max - min || 1;
    const pct = Math.max(0, Math.min(1, (num - min) / span));
    const disp = suffix
        ? `${Math.round(num)}${suffix}`
        : (Math.abs(num) < 0.005 ? '0' : (Number.isInteger(step) ? String(Math.round(num)) : num.toFixed(step < 0.05 ? 2 : 1)));
    const styleVars = `--p:${pct.toFixed(3)};--o:${bipolar ? '0.5' : '0'};${colorTrack ? `--track:${colorTrack};` : ''}`;
    const kindAttr = colorTrack ? ' data-kind="color"' : '';
    const extraAttr = dataAttr ? ` ${dataAttr}` : '';
    const delBtn = removable
        ? `<button class="ui-icon-button small" type="button" data-ph-del="${escAttr(id)}" title="Remove ${escAttr(label)}" aria-label="Remove ${escAttr(label)}">${icon('minus', 14)}</button>`
        : `<span class="bd-dev-val" data-dev-val="${escAttr(id)}">${escAttr(disp)}</span>`;
    return `<div class="bd-dev-row">`
        + `<span class="bd-dev-lbl" title="${escAttr(label)}">${escAttr(label)}</span>`
        + `<div class="bd-slider"${kindAttr} style="${styleVars}">`
        + `<div class="bd-slider-track"></div>`
        + `<div class="bd-slider-knob"></div>`
        + `<input type="range" min="${min}" max="${max}" step="${step}" value="${num}" data-dev-kernel="${escAttr(id)}" data-ph-val="${escAttr(id)}" data-dev-suffix="${escAttr(suffix)}"${extraAttr} aria-label="${escAttr(label)}" />`
        + `</div>`
        + delBtn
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
    const stack = Array.isArray(node.photoStack) ? node.photoStack : [];
    const activeAdjustments = stack.filter(e => lightAndColor.some(d => d.id === e.id));
    const activeFilters = stack.filter(e => filterDefs.some(d => d.id === e.id));
    const blendModes = ['Normal', 'Darken', 'Multiply', 'Color burn', 'Lighten', 'Screen', 'Color dodge', 'Overlay', 'Soft light', 'Hard light', 'Difference', 'Exclusion'];
    const curBlend = node.blendMode || 'normal';

    const renderAccRow = (entry, defs, isFilter = false) => {
        const def = defs.find(d => d.id === entry.id);
        if (!def) return '';
        return `<div class="bd-ph-acc">`
            + `<div class="bd-ph-acc-head">`
            + `<span class="bd-ph-acc-title">${icon('chevronDown', 12)} ${escAttr(def.label)}</span>`
            + `<span class="bd-ph-acc-acts">`
            + `<button type="button" class="ui-icon-button small" title="Toggle ${escAttr(def.label)}" aria-label="Toggle ${escAttr(def.label)}">${icon('eye', 14)}</button>`
            + `<button type="button" class="ui-icon-button small" data-ph-del="${escAttr(def.id)}" title="Remove ${escAttr(def.label)}" aria-label="Remove ${escAttr(def.label)}">${icon('minus', 14)}</button>`
            + `</span></div>`
            + (isFilter
                ? `<div class="bd-dev-select-row" style="padding:0;margin-bottom:4px"><span class="bd-dev-lbl">Blend</span><select class="bd-dev-select" aria-label="Filter blend">${blendModes.map(m => `<option value="${m.toLowerCase()}">${m}</option>`).join('')}</select></div>`
                : '')
            + bdSliderRow({
                id: def.id,
                label: isFilter ? 'Opacity' : def.label,
                min: def.min,
                max: def.max,
                step: def.step,
                val: entry.value,
                bipolar: def.min < 0 && def.max > 0,
            })
            + (isFilter ? `<button type="button" class="bd-btn-outline" style="width:100%;margin-top:6px" data-ph-bake="${escAttr(def.id)}">Apply to pixels</button>` : '')
            + `</div>`;
    };

    const fgColor = (Array.isArray(node.fills) && node.fills[0]?.color) || node.fill || '#E12631';

    return `<section class="inspector-section bd-ph-head">`
        + `<div class="section-heading" style="height:44px;min-height:44px">`
        + `<span class="section-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escAttr(node.name || 'Image')}</span>`
        + `<span style="display:inline-flex;align-items:center;gap:2px">`
        + `<button type="button" class="ui-icon-button small" data-ph-new-pixel title="New pixel layer" aria-label="New pixel layer">${icon('layers', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-ph-rasterize title="Rasterize" aria-label="Rasterize">${icon('frame', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-ph-clip-below title="Clip to layer below" aria-label="Clip to layer below">${icon('cornerRightUp', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-action="selectionMenu" title="More actions" aria-label="More actions">${icon('moreHorizontal', 14)}</button>`
        + `</span></div></section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Layer</span><span style="display:inline-flex;align-items:center;gap:2px"><button type="button" class="ui-icon-button small" data-visibility="${escAttr(node.id)}" title="Toggle visibility" aria-label="Toggle visibility">${icon(node.visible === false ? 'eyeOff' : 'eye', 14)}</button><button type="button" class="ui-icon-button small" data-blend-mode-btn title="Layer blend options" aria-label="Layer blend options">${icon('sliders', 14)}</button></span></div>`
        + `<select class="bd-dev-select" data-ph-layer-blend aria-label="Blend mode" style="margin-bottom:8px">${blendModes.map(m => `<option value="${m.toLowerCase().replace(/\s+/g, '-')}"${curBlend === m.toLowerCase().replace(/\s+/g, '-') ? ' selected' : ''}>${m}</option>`).join('')}</select>`
        + `<div class="bd-ph-two" style="margin-bottom:8px">`
        + `<label class="bd-ph-metric"><span class="small-label">Opacity</span><span class="field"><span>${icon('opacity', 12)}</span><input type="number" min="0" max="100" value="${Math.round((node.opacity ?? 1) * 100)}" data-prop="opacity" aria-label="Opacity"><i class="unit">%</i></span></label>`
        + `<label class="bd-ph-metric"><span class="small-label">Fill opacity</span><span class="field"><span>${icon('grid', 12)}</span><input type="number" min="0" max="100" value="100" aria-label="Fill opacity"><i class="unit">%</i></span></label>`
        + `</div>`
        + `<div class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Styles</span><select class="bd-dev-select" data-ph-styles aria-label="Layer styles"><option value="none">None</option><option value="drop">Drop Shadow</option><option value="inner">Inner Shadow</option><option value="bevel">Bevel &amp; Emboss</option><option value="open">Layer Styles…</option></select></div>`
        + `</section>`
        + `<section class="inspector-section" data-photo-tab>`
        + `<div class="section-heading">Histogram</div>`
        + `<div class="bd-histogram bd-histogram-inline">`
        + `<canvas class="photo-histogram-canvas" data-ph-histogram width="208" height="80"></canvas>`
        + `</div>`
        + `<div class="ph-stats" data-ph-stats><span>Mean <b>—</b></span><span>Median <b>—</b></span><span>SD <b>—</b></span></div>`
        + `<div class="ph-seg bd-seg" role="group" aria-label="Histogram channel"><button type="button" class="ph-seg-btn active" data-ph-ch="rgb">RGB</button><button type="button" class="ph-seg-btn" data-ph-ch="luma">Luma</button><button type="button" class="ph-seg-btn" data-ph-ch="r">R</button><button type="button" class="ph-seg-btn" data-ph-ch="g">G</button><button type="button" class="ph-seg-btn" data-ph-ch="b">B</button></div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Quick edits</div>`
        + `<div class="cmp-props" style="gap:6px">`
        + `<div class="ph-grid2"><button class="bd-btn-outline" type="button" data-ph-select-subject>Select subject</button><button class="bd-btn-outline" type="button" data-ph-remove-bg>Remove BG</button></div>`
        + `<div class="bd-dev-select-row" style="padding:0;grid-template-columns:56px minmax(0,1fr)"><span class="bd-dev-lbl">Cutout</span><select class="bd-dev-select" data-ph-cutout-model aria-label="Cutout model">${[['auto', 'Auto'], ['fast', 'Fast · 1.3 MB'], ['hd', 'HD · 43 MB'], ['ultra', 'Ultra · 43 MB'], ['classic', 'Classic']].map(([v, l]) => `<option value="${v}"${(node.photoCutoutModel || 'auto') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`
        + `<div class="ph-grid2"><button class="bd-btn-outline" type="button" data-ph-quick="sky">Select sky</button><button class="bd-btn-outline" type="button" data-ph-quick="focus">Focus area</button></div>`
        + `<div class="ph-grid2"><button class="bd-btn-outline" type="button" data-ph-quick="liquify">Liquify</button><button class="bd-btn-outline" type="button" data-ph-quick="transform">Transform</button></div>`
        + `<div class="small-label" style="margin-top:2px">Auto</div>`
        + `<div class="bd-auto-bar"><button type="button" data-ph-auto="tone">Tone</button><button type="button" data-ph-auto="contrast">Contrast</button><button type="button" data-ph-auto="color">Color</button><button type="button" data-ph-auto="wb">WB</button></div>`
        + `</div></section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Adjustments</span><span style="display:inline-flex;align-items:center;gap:2px"><button type="button" class="ui-icon-button small" data-ph-ba title="Before / after" aria-label="Before / after">${icon('eye', 14)}</button><button type="button" class="ui-icon-button small" data-ph-looks-btn title="Looks / 3D LUT" aria-label="Looks">${icon('blend', 14)}</button><button type="button" class="ui-icon-button small" data-ph-add-adj-btn title="Add adjustment" aria-label="Add adjustment">${icon('plus', 14)}</button></span></div>`
        + activeAdjustments.map(e => renderAccRow(e, lightAndColor, false)).join('')
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Filters</span><button type="button" class="ui-icon-button small" data-ph-add-filter-btn title="Add filter" aria-label="Add filter">${icon('plus', 14)}</button></div>`
        + activeFilters.map(e => renderAccRow(e, filterDefs, true)).join('')
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Layer mask</span><button type="button" class="ui-icon-button small" data-ph-add-mask title="Add layer mask" aria-label="Add layer mask">${icon('plus', 14)}</button></div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Channels</div>`
        + `<div class="ph-seg bd-seg" role="group" aria-label="Channels"><button type="button" class="ph-seg-btn active" data-ph-channel="all">All</button><button type="button" class="ph-seg-btn" data-ph-channel="r">R</button><button type="button" class="ph-seg-btn" data-ph-channel="g">G</button><button type="button" class="ph-seg-btn" data-ph-channel="b">B</button><button type="button" class="ph-seg-btn" data-ph-channel="a">A</button><button type="button" class="ph-seg-btn" data-ph-channel="mask">Mask</button></div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Colors</span><span style="display:inline-flex;align-items:center;gap:2px"><button type="button" class="ui-icon-button small" title="Swatches" aria-label="Swatches">${icon('palette', 14)}</button><button type="button" class="ui-icon-button small" title="Eyedropper" aria-label="Eyedropper">${icon('pipette', 14)}</button><button type="button" class="ui-icon-button small" title="Swap colors" aria-label="Swap colors">${icon('arrowLeftRight', 14)}</button><button type="button" class="ui-icon-button small" title="Reset colors" aria-label="Reset colors">${icon('rotate', 14)}</button></span></div>`
        + `<div class="bd-ph-colors">`
        + `<div class="bd-ph-cpill"><span class="bd-code-sw" style="background:${escAttr(fgColor)}"></span><span>${escAttr(String(fgColor).replace('#', '').toUpperCase())}</span></div>`
        + `<div class="bd-ph-cpill"><span class="bd-code-sw" style="background:#FFFFFF"></span><span>FFFFFF</span></div>`
        + `</div></section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading"><span>Color profile</span><span style="display:inline-flex;align-items:center;gap:2px"><button type="button" class="ui-icon-button small" data-ph-prepress title="Prepress export" aria-label="Prepress export">${icon('printer', 14)}</button><button type="button" class="ui-icon-button small" data-ph-colormanage title="Color management" aria-label="Color management">${icon('sliders', 14)}</button></span></div>`
        + `<div class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Profile</span><span style="font:var(--bd-text-body)">sRGB</span></div>`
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
            ? validation.uniforms.map(u => bdSliderRow({
                id: u.name,
                label: u.name,
                min: u.min,
                max: u.max,
                step: 0.05,
                val: curParams[u.name] ?? u.default,
                bipolar: u.min < 0 && u.max > 0,
                dataAttr: `data-sd-uniform="${escAttr(u.name)}"`,
            })).join('')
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
        const n = getNode();
        if (!n) return;
        doc.set(n, 'selectionMask', 'subject');
        toast(`Subject selected: ${n.name || n.type}.`);
        refresh();
    });

    const hCanvas = root.querySelector('[data-ph-histogram]');
    const statsEl = root.querySelector('[data-ph-stats]');
    let currentChannel = 'rgb';
    let activeHist = computeHistogram(null);

    const paintHist = (hist) => {
        activeHist = hist;
        if (statsEl && hist.count) {
            statsEl.innerHTML = `<span>Mean <b>${hist.mean}</b></span><span>Median <b>${hist.median}</b></span><span>SD <b>${hist.sd}</b></span>`;
        }
        drawHistogram(hCanvas, hist, currentChannel);
    };

    const findImageSource = (n) => {
        if (!n) return null;
        const assets = doc?.data?.assets || {};
        if (n.assetId && assets[n.assetId]) return { src: assets[n.assetId] };
        const fills = Array.isArray(n.fills) ? n.fills : [];
        for (const f of fills) {
            if (f?.type === 'image') {
                if (f.imageEl?.complete && f.imageEl.naturalWidth > 0) return { el: f.imageEl };
                if (f.image && assets[f.image]) return { src: assets[f.image] };
                if (f.src) return { src: f.src };
            }
        }
        const kids = typeof doc?.children === 'function' ? doc.children(n.id) : (Array.isArray(doc?.nodes) ? doc.nodes.filter(c => c.parentId === n.id) : []);
        for (const k of kids) {
            const hit = findImageSource(k);
            if (hit) return hit;
        }
        return null;
    };

    const sampleFromElement = (imgEl) => {
        try {
            const c = document.createElement('canvas');
            const maxDim = 96;
            const scale = Math.min(1, maxDim / Math.max(imgEl.naturalWidth || 1, imgEl.naturalHeight || 1));
            c.width = Math.max(1, Math.round((imgEl.naturalWidth || 1) * scale));
            c.height = Math.max(1, Math.round((imgEl.naturalHeight || 1) * scale));
            const g = c.getContext('2d');
            g.drawImage(imgEl, 0, 0, c.width, c.height);
            return g.getImageData(0, 0, c.width, c.height).data;
        } catch {
            return null;
        }
    };

    const sampleFromFills = (n) => {
        if (!n || typeof document === 'undefined') return null;
        try {
            const c = document.createElement('canvas');
            c.width = 64; c.height = 64;
            const g = c.getContext('2d');
            const drawSolidOrGrad = (fillColor, op = 1) => {
                if (!fillColor || fillColor === 'none') return;
                g.globalAlpha = op;
                g.fillStyle = fillColor;
                g.fillRect(0, 0, 64, 64);
                g.globalAlpha = 1;
            };
            if (Array.isArray(n.fills) && n.fills.length) {
                n.fills.forEach(f => { if (f?.color && f.visible !== false) drawSolidOrGrad(f.color, f.opacity ?? 1); });
            } else if (n.fill && n.fill !== 'none') {
                drawSolidOrGrad(n.fill, n.opacity ?? 1);
            }
            if (n.stroke && n.stroke !== 'none') {
                g.strokeStyle = n.stroke;
                g.lineWidth = 8;
                g.strokeRect(4, 4, 56, 56);
            }
            const kids = typeof doc?.children === 'function' ? doc.children(n.id) : (Array.isArray(doc?.nodes) ? doc.nodes.filter(k => k.parentId === n.id) : []);
            kids.slice(0, 8).forEach((k, idx) => {
                const col = (Array.isArray(k.fills) && k.fills[0]?.color) || k.fill;
                if (col && col !== 'none') {
                    g.fillStyle = col;
                    g.fillRect((idx % 4) * 16, Math.floor(idx / 4) * 32, 16, 32);
                }
            });
            return g.getImageData(0, 0, 64, 64).data;
        } catch {
            return null;
        }
    };

    const nodeNow = getNode();
    const imgHit = findImageSource(nodeNow);
    if (imgHit?.el) {
        paintHist(computeHistogram(sampleFromElement(imgHit.el)));
    } else if (imgHit?.src) {
        const cached = _histImgCache.get(imgHit.src);
        if (cached?.complete && cached.naturalWidth > 0) {
            paintHist(computeHistogram(sampleFromElement(cached)));
        } else {
            paintHist(computeHistogram(sampleFromFills(nodeNow)));
            const im = new Image();
            im.crossOrigin = 'anonymous';
            im.onload = () => {
                _histImgCache.set(imgHit.src, im);
                if (hCanvas?.isConnected) paintHist(computeHistogram(sampleFromElement(im)));
            };
            im.src = imgHit.src;
        }
    } else {
        paintHist(computeHistogram(sampleFromFills(nodeNow)));
    }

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
        btn.addEventListener('click', () => {
            const act = btn.getAttribute('data-ph-quick');
            const n = getNode();
            if (!n) return;
            if (act === 'sky' || act === 'focus') {
                doc.set(n, 'selectionMask', act);
                toast(`Selected ${act} mask on ${n.name || n.type}.`);
                refresh();
            } else if (act === 'liquify') {
                doc.set(n, 'photoTool', 'liquify');
                window.midas?.setTool?.('liquify');
                toast('Liquify brush ready — drag on canvas.');
            } else if (act === 'transform') {
                window.midas?.actions?.vectorWarp?.();
                toast('Transform / Warp opened.');
            }
        });
    });
    const openAddMenu = (btn, defs, kind) => {
        document.querySelectorAll('.bd-select-menu').forEach(el => el.remove());
        const r = btn.getBoundingClientRect();
        const menu = document.createElement('div');
        menu.className = 'bd-select-menu';
        menu.style.minWidth = '168px';
        menu.style.left = `${Math.max(8, Math.round(r.right - 168))}px`;
        menu.style.top = `${Math.min(window.innerHeight - 260, Math.round(r.bottom + 4))}px`;
        menu.innerHTML = defs.slice(0, 14).map(d =>
            `<button type="button" class="bd-select-opt" data-add-id="${escAttr(d.id)}"><span class="bd-select-chk"></span><span>${escAttr(d.label)}</span></button>`
        ).join('');
        document.body.appendChild(menu);
        menu.addEventListener('click', ev => {
            const pick = ev.target.closest('[data-add-id]');
            if (!pick) return;
            const id = pick.dataset.addId;
            menu.remove();
            const n = getNode();
            const def = defs.find(d => d.id === id);
            if (!n || !def) return;
            const stack = Array.isArray(n.photoStack) ? [...n.photoStack] : [];
            if (!stack.some(e => e.id === id)) {
                stack.push({ id, value: def.default ?? 0, enabled: true });
                doc.set(n, 'photoStack', stack);
                toast(`Added ${kind}: ${def.label}`);
                refresh();
            }
        });
        setTimeout(() => {
            const off = ev => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('mousedown', off); } };
            document.addEventListener('mousedown', off);
        }, 0);
    };
    const allAdjNow = photoAdjustments();
    root.querySelector('[data-ph-add-adj-btn]')?.addEventListener('click', e => openAddMenu(e.currentTarget, allAdjNow.filter(a => !FILTER_CATEGORIES.has(a.category)), 'adjustment'));
    root.querySelector('[data-ph-add-filter-btn]')?.addEventListener('click', e => openAddMenu(e.currentTarget, allAdjNow.filter(a => FILTER_CATEGORIES.has(a.category)), 'filter'));
    root.querySelector('[data-ph-looks-btn]')?.addEventListener('click', () => window.midas?.actions?.lutPicker?.());
    root.querySelector('[data-ph-prepress]')?.addEventListener('click', () => window.midas?.actions?.prepressExport?.());
    root.querySelector('[data-ph-colormanage]')?.addEventListener('click', () => window.midas?.actions?.colorManagement?.());
    root.querySelector('[data-ph-styles]')?.addEventListener('change', e => {
        if (e.target.value === 'open') window.midas?.actions?.layerStyles?.();
    });
    root.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
            const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
            if (out) out.textContent = Math.abs(v) < 0.005 ? '0' : String(Number.isInteger(Number(inp.step || 1)) ? Math.round(v) : v.toFixed(1));
        });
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
    return `<section class="inspector-section">`
        + `<div class="section-heading" style="display:flex;justify-content:space-between;align-items:center">`
        + `<span class="section-title">${escAttr(node.name || node.type || 'Layer')}</span>`
        + `<button type="button" class="ui-icon-button small" data-code-open-design title="Open in Design" aria-label="Open in Design">${icon('viewGrid', 14)}</button>`
        + `</div>`
        + `</section>`
        + `<section class="inspector-section" data-code-tab>`
        + `<div class="section-heading" style="display:flex;justify-content:space-between;align-items:center"><span>Code</span>`
        + `<span style="display:inline-flex;align-items:center;gap:2px">`
        + `<button type="button" class="ui-icon-button small" data-code-copy-agent title="Copy for agent" aria-label="Copy for agent">${icon('sparkles', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-code-copy title="Copy code" aria-label="Copy code">${icon('copy', 14)}</button>`
        + `</span></div>`
        + `<div class="code-tabs" role="tablist">${tabsHtml}</div>`
        + `<pre class="code-block" data-code-output>${escAttr(bodyCode)}</pre>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Layout and box</div>`
        + `<div class="bd-box" data-kind="border">`
        + `<span data-at="top">${bw}</span>`
        + `<span data-at="right">${bw}</span>`
        + `<span data-at="bottom">${bw}</span>`
        + `<span data-at="left">${bw}</span>`
        + `<div class="bd-box" data-kind="padding">`
        + `<span data-at="top">${padT}</span>`
        + `<span data-at="right">${padR}</span>`
        + `<span data-at="bottom">${padB}</span>`
        + `<span data-at="left">${padL}</span>`
        + `<span data-at="content">${w} × ${h}</span>`
        + `</div>`
        + `</div>`
        + `<div class="cmp-props" style="margin-top:10px">`
        + `<div class="cmp-prop2"><span class="small-label">Width</span><span class="bm-val">${w}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Height</span><span class="bm-val">${h}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Left</span><span class="bm-val">${Math.round(node.x || 0)}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Top</span><span class="bm-val">${Math.round(node.y || 0)}px</span></div>`
        + `<div class="cmp-prop2"><span class="small-label">Radius</span><span class="bm-val">${Math.round(node.radius || 0)}px</span></div>`
        + `</div>`
        + `</section>`
        + (() => {
            const varEntries = Object.entries({ ...(node.vars || {}), ...(node.propBind || {}) });
            const varsBody = varEntries.length
                ? varEntries.map(([k, v]) => `<div class="cmp-prop2"><span class="small-label">${escAttr(k)}</span><span class="bm-val">${escAttr(typeof v === 'string' ? v : (v?.name || 'bound'))}</span></div>`).join('')
                : `<div class="empty-state" style="padding:8px 0">No variables bound</div>`;
            const colorSwatches = [];
            if (Array.isArray(node.fills) && node.fills.length) {
                node.fills.forEach(f => { if (f?.color) colorSwatches.push({ color: f.color, opacity: Math.round((f.opacity ?? 1) * 100) }); });
            } else if (node.fill && node.fill !== 'none') {
                colorSwatches.push({ color: node.fill, opacity: Math.round((node.opacity ?? 1) * 100) });
            }
            if (node.stroke && node.stroke !== 'none') {
                colorSwatches.push({ color: node.stroke, opacity: Math.round((node.strokeOpacity ?? 1) * 100), isStroke: true });
            }
            const colorsBody = colorSwatches.length
                ? colorSwatches.map(c => `<div class="bd-code-swatch-row"><span class="bd-code-sw" style="background:${escAttr(c.color)}"></span><span class="bd-code-hex">${escAttr(String(c.color).toUpperCase())}</span><span class="bd-code-op">${c.opacity}%</span></div>`).join('')
                : `<div class="empty-state" style="padding:8px 0">No colors</div>`;
            const typoSec = node.type === 'text'
                ? `<section class="inspector-section"><div class="section-heading">Typography</div><div class="cmp-props">`
                  + `<div class="cmp-prop2"><span class="small-label">Family</span><span class="bm-val">${escAttr(node.fontFamily || 'Inter')}</span></div>`
                  + `<div class="cmp-prop2"><span class="small-label">Weight</span><span class="bm-val">${escAttr(node.fontWeight || 400)}</span></div>`
                  + `<div class="cmp-prop2"><span class="small-label">Size</span><span class="bm-val">${Math.round(node.fontSize || 14)}px</span></div>`
                  + `<div class="cmp-prop2"><span class="small-label">Line height</span><span class="bm-val">${escAttr(node.lineHeight || 1.35)}</span></div>`
                  + `</div></section>`
                : '';
            return `<section class="inspector-section"><div class="section-heading">Variables</div><div class="cmp-props">${varsBody}</div></section>`
                + `<section class="inspector-section"><div class="section-heading">Colors</div><div class="cmp-props">${colorsBody}</div></section>`
                + typoSec;
        })();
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
    container?.querySelector?.('[data-code-copy-agent]')?.addEventListener('click', async () => {
        const title = container?.querySelector?.('.section-title')?.textContent?.trim() || 'Layer';
        const txt = getCode?.() || container?.querySelector?.('[data-code-output]')?.textContent || '';
        const payload = `// Layer: ${title}\n${txt}`;
        try {
            await navigator.clipboard.writeText(payload);
            toast?.('Copied for agent.');
        } catch {
            toast?.('Ready to copy for agent.');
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
 * Renders the dedicated Bleed-exact `Develop` mode panel (`view_develop.blood` + `app.css`):
 * Histogram -> Facts row -> 5-icon tool strip -> Scrollable Profile / Basic / Color / Detail / Optics -> Sticky Footer.
 * @param {any} node
 * @returns {string}
 */
export function developModeHtml(node) {
    const stack = Array.isArray(node?.photoStack) ? node.photoStack : [];
    const getVal = (id, def = 0) => stack.find(e => e.id === id)?.value ?? def;
    const sliderRow = (opts) => bdSliderRow({ ...opts, val: getVal(opts.id, opts.def ?? 0) });

    const secHead = (title) =>
        `<div class="bd-dev-sec-head">`
        + `<span class="bd-dev-sec-title" role="button" tabindex="0">${escAttr(title)}</span>`
        + `<span class="bd-dev-sec-acts">`
        + `<button type="button" class="ui-icon-button small" data-dev-sec-vis="${escAttr(title)}" title="Toggle ${escAttr(title)}" aria-label="Toggle ${escAttr(title)}">${icon('eye', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-dev-sec-more="${escAttr(title)}" title="More options" aria-label="More options">${icon('moreHorizontal', 14)}</button>`
        + `</span></div>`;

    const dims = `${Math.round(node?.w || 256)} × ${Math.round(node?.h || 256)}`;

    const topBar = `<div class="bd-dev-top">`
        + `<button type="button" class="ui-icon-button small" data-dev-compare title="Before / after" aria-label="Before / after">${icon('eye', 14)}</button>`
        + `<span class="bd-dev-compare-caret" aria-hidden="true">${icon('chevronDown', 11)}</span>`
        + `<button type="button" class="ui-icon-button small" data-dev-backdrop title="Backdrop" aria-label="Backdrop">${icon('moon', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-dev-softproof title="Soft proof" aria-label="Soft proof">${icon('printer', 14)}</button>`
        + `<span class="bd-dev-zoom">100% ${icon('chevronDown', 10)}</span>`
        + `<button type="button" class="bd-btn-soft bd-dev-cancel" data-dev-cancel>Cancel</button>`
        + `<button type="button" class="share-button primary-share bd-dev-done" data-dev-done>Done</button>`
        + `</div>`;

    const histogram = `<div class="bd-histogram" data-photo-tab>`
        + `<canvas class="photo-histogram-canvas" data-ph-histogram width="273" height="80"></canvas>`
        + `<button type="button" class="bd-histogram-clip" data-at="shadow" aria-pressed="false" title="Shadow clipping" aria-label="Shadow clipping"></button>`
        + `<button type="button" class="bd-histogram-clip" data-at="highlight" aria-pressed="false" title="Highlight clipping" aria-label="Highlight clipping"></button>`
        + `</div>`
        + `<div class="bd-dev-facts">`
        + `<span class="bd-dev-dims">${dims}</span>`
        + `<span class="bd-dev-facts-acts">`
        + `<button type="button" class="ui-icon-button small" data-dev-more title="More options" aria-label="More options">${icon('moreHorizontal', 14)}</button>`
        + `<button type="button" class="ui-icon-button small" data-dev-wb-pick title="White balance picker" aria-label="White balance picker">${icon('pipette', 14)}</button>`
        + `</span></div>`
        + `<div class="bd-dev-tools dev-filmstrip" role="toolbar" aria-label="Develop tools">`
        + `<button type="button" class="bd-dev-tool active" data-dev-tool="adjust" title="Adjust" aria-label="Adjust">${icon('sliders', 16)}</button>`
        + `<button type="button" class="bd-dev-tool" data-dev-tool="crop" title="Crop" aria-label="Crop">${icon('crop', 16)}</button>`
        + `<button type="button" class="bd-dev-tool" data-dev-tool="heal" title="Heal" aria-label="Heal">${icon('bandage', 16)}</button>`
        + `<button type="button" class="bd-dev-tool" data-dev-tool="mask" title="Mask" aria-label="Mask">${icon('target', 16)}</button>`
        + `<button type="button" class="bd-dev-tool" data-dev-tool="optics" title="Optics" aria-label="Optics">${icon('aperture', 16)}</button>`
        + `</div>`;

    const profileSec = `<section class="bd-dev-section">`
        + secHead('Profile')
        + `<div class="bd-dev-seg" role="tablist" aria-label="Color mode">`
        + `<button type="button" class="active" data-dev-colormode="color" role="tab">Color</button>`
        + `<button type="button" data-dev-colormode="bw" role="tab">Black and white</button>`
        + `</div>`
        + `<div class="bd-dev-select-row"><span class="bd-dev-lbl">Profile</span>`
        + `<select class="bd-dev-select" data-dev-profile aria-label="Profile">`
        + `<option value="standard">Standard</option><option value="fuji400h">Fuji 400H</option><option value="portra">Kodak Portra</option><option value="trix">Tri-X B&amp;W</option><option value="velvia">Velvia 50</option>`
        + `</select></div>`
        + sliderRow({ id: 'lut_3d', label: 'Amount', min: 0, max: 100, step: 1, def: 100, bipolar: false, suffix: '%' })
        + `</section>`;

    const basicSec = `<section class="bd-dev-section">`
        + secHead('Basic')
        + `<div class="bd-dev-sub"><span>White balance</span><button type="button" class="ui-icon-button small" data-dev-wb-pick title="Pick white balance" aria-label="Pick white balance">${icon('pipette', 14)}</button></div>`
        + `<div class="bd-dev-select-row"><span class="bd-dev-lbl">Preset</span>`
        + `<select class="bd-dev-select" data-dev-wb-preset aria-label="White balance preset">`
        + `<option value="original">Original</option><option value="as-shot">As Shot</option><option value="daylight">Daylight</option><option value="cloudy">Cloudy</option><option value="tungsten">Tungsten</option>`
        + `</select></div>`
        + sliderRow({ id: 'wb_cat16', label: 'Temperature', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #4b86e8, #d9d9d9, #d4a644)' })
        + sliderRow({ id: 'color_matrix', label: 'Tint', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #52a35f, #d9d9d9, #a963a8)' })
        + `<div class="bd-dev-sub"><span>Tone</span><button type="button" class="bd-dev-auto" data-dev-auto>Auto</button></div>`
        + sliderRow({ id: 'exposure', label: 'Exposure', min: -4, max: 4, step: 0.05, def: 0 })
        + sliderRow({ id: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'highlights', label: 'Highlights', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'shadows', label: 'Shadows', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'whites', label: 'Whites', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'blacks', label: 'Blacks', min: -100, max: 100, step: 1, def: 0 })
        + `<div class="bd-dev-sub"><span>Presence</span></div>`
        + sliderRow({ id: 'texture', label: 'Texture', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'clarity', label: 'Clarity', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'dehaze', label: 'Dehaze', min: -100, max: 100, step: 1, def: 0 })
        + `</section>`;

    const toneCurveSec = `<section class="bd-dev-section">`
        + secHead('Tone Curve')
        + `<div class="bd-dev-seg bd-dev-seg-5" role="tablist" aria-label="Tone curve mode">`
        + ['Regions', 'Points', 'R', 'G', 'B'].map((l, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-dev-curve-tab="${l.toLowerCase()}" role="tab">${l}</button>`).join('')
        + `</div>`
        + `<div class="bd-dev-curve-well">`
        + `<svg class="bd-dev-curve-svg" viewBox="0 0 200 120" preserveAspectRatio="none" aria-label="Tone curve">`
        + `<line x1="50" y1="0" x2="50" y2="120" stroke="currentColor" stroke-opacity="0.1" />`
        + `<line x1="100" y1="0" x2="100" y2="120" stroke="currentColor" stroke-opacity="0.1" />`
        + `<line x1="150" y1="0" x2="150" y2="120" stroke="currentColor" stroke-opacity="0.1" />`
        + `<line x1="0" y1="40" x2="200" y2="40" stroke="currentColor" stroke-opacity="0.1" />`
        + `<line x1="0" y1="80" x2="200" y2="80" stroke="currentColor" stroke-opacity="0.1" />`
        + `<line x1="0" y1="120" x2="200" y2="0" stroke="currentColor" stroke-opacity="0.2" stroke-dasharray="3 3" />`
        + `<path data-dev-curve-path d="M0,120 C50,90 150,30 200,0" fill="none" stroke="currentColor" stroke-width="1.75" />`
        + `</svg></div>`
        + sliderRow({ id: 'curve_highlights', label: 'Highlights', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'curve_lights', label: 'Lights', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'curve_darks', label: 'Darks', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'curve_shadows', label: 'Shadows', min: -100, max: 100, step: 1, def: 0 })
        + `</section>`;

    const mixerColors = ['Red', 'Orange', 'Yellow', 'Green', 'Aqua', 'Blue', 'Purple', 'Magenta'];
    const colorMixerSec = `<section class="bd-dev-section">`
        + secHead('Color Mixer')
        + `<div class="bd-dev-seg bd-dev-seg-3" role="tablist" aria-label="Color Mixer channel">`
        + `<button type="button" class="active" data-dev-mixer-tab="hue" role="tab">Hue</button>`
        + `<button type="button" data-dev-mixer-tab="sat" role="tab">Saturation</button>`
        + `<button type="button" data-dev-mixer-tab="lum" role="tab">Luminance</button>`
        + `</div>`
        + mixerColors.map(c => sliderRow({ id: `mix_${c.toLowerCase()}`, label: c, min: -100, max: 100, step: 1, def: 0 })).join('')
        + `</section>`;

    const detailSec = `<section class="bd-dev-section">`
        + secHead('Detail')
        + sliderRow({ id: 'sharpen_usm', label: 'Sharpen', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + sliderRow({ id: 'denoise_luma', label: 'Luma Noise', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + sliderRow({ id: 'denoise_chroma', label: 'Chroma Noise', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + `</section>`;

    const opticsSec = `<section class="bd-dev-section">`
        + secHead('Optics')
        + sliderRow({ id: 'lens_distortion', label: 'Distortion', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'ca_fix', label: 'CA Fix', min: -100, max: 100, step: 1, def: 0 })
        + `</section>`;

    const effectsSec = `<section class="bd-dev-section">`
        + secHead('Effects')
        + sliderRow({ id: 'vignette', label: 'Vignette', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'vignette_midpoint', label: 'Midpoint', min: 0, max: 100, step: 1, def: 50, bipolar: false })
        + sliderRow({ id: 'vignette_roundness', label: 'Roundness', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'vignette_feather', label: 'Feather', min: 0, max: 100, step: 1, def: 50, bipolar: false })
        + sliderRow({ id: 'grain', label: 'Grain', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + sliderRow({ id: 'grain_size', label: 'Size', min: 0, max: 100, step: 1, def: 25, bipolar: false })
        + sliderRow({ id: 'grain_roughness', label: 'Roughness', min: 0, max: 100, step: 1, def: 50, bipolar: false })
        + `</section>`;

    const lensBlurSec = `<section class="bd-dev-section">`
        + secHead('Lens Blur')
        + sliderRow({ id: 'lens_blur_amount', label: 'Blur Amount', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + sliderRow({ id: 'lens_blur_range', label: 'Focal Range', min: 0, max: 100, step: 1, def: 50, bipolar: false })
        + sliderRow({ id: 'lens_blur_boost', label: 'Bokeh Boost', min: 0, max: 100, step: 1, def: 0, bipolar: false })
        + `</section>`;

    const gradingSec = `<section class="bd-dev-section">`
        + secHead('Color Grading')
        + `<div class="bd-cg-wheels">`
        + [['shadows', 'Shadows'], ['midtones', 'Midtones'], ['highlights', 'Highlights']].map(([k, l]) =>
            `<div class="bd-cg-wheel-col"><div class="bd-cg-wheel" data-cg-wheel="${k}"><span class="bd-cg-puck" data-cg-puck="${k}"></span></div><span class="small-label">${l}</span></div>`
        ).join('') + `</div>`
        + sliderRow({ id: 'cg_blending', label: 'Blending', min: 0, max: 100, step: 1, def: 50, bipolar: false })
        + sliderRow({ id: 'cg_balance', label: 'Balance', min: -100, max: 100, step: 1, def: 0 })
        + `</section>`;

    const geometrySec = `<section class="bd-dev-section">`
        + secHead('Geometry')
        + `<div class="bd-dev-seg bd-dev-seg-5" role="tablist" aria-label="Upright">`
        + ['Off', 'Auto', 'Level', 'Vert', 'Full'].map((l, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-dev-upright="${l.toLowerCase()}">${l}</button>`).join('')
        + `</div>`
        + sliderRow({ id: 'geo_vertical', label: 'Vertical', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'geo_horizontal', label: 'Horizontal', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'geo_rotate', label: 'Rotate', min: -45, max: 45, step: 0.1, def: 0, suffix: '°' })
        + sliderRow({ id: 'geo_aspect', label: 'Aspect', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'geo_scale', label: 'Scale', min: 50, max: 150, step: 1, def: 100, bipolar: false, suffix: '%' })
        + `</section>`;

    const calibrationSec = `<section class="bd-dev-section">`
        + secHead('Calibration')
        + sliderRow({ id: 'cal_shadow_tint', label: 'Shadows', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #4b8f5f, #d9d9d9, #9b59b6)' })
        + sliderRow({ id: 'cal_red_hue', label: 'Red Hue', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #e11d48, #ef4444, #f97316)' })
        + sliderRow({ id: 'cal_red_sat', label: 'Red Sat', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'cal_green_hue', label: 'Green Hue', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #eab308, #22c55e, #06b6d4)' })
        + sliderRow({ id: 'cal_green_sat', label: 'Green Sat', min: -100, max: 100, step: 1, def: 0 })
        + sliderRow({ id: 'cal_blue_hue', label: 'Blue Hue', min: -100, max: 100, step: 1, def: 0, colorTrack: 'linear-gradient(90deg, #06b6d4, #3b82f6, #8b5cf6)' })
        + sliderRow({ id: 'cal_blue_sat', label: 'Blue Sat', min: -100, max: 100, step: 1, def: 0 })
        + `</section>`;

    const footer = `<div class="bd-dev-foot">`
        + `<button type="button" class="ui-icon-button small" data-dev-copy title="Copy adjustments" aria-label="Copy adjustments">${icon('copy', 14)}</button>`
        + `<button type="button" class="bd-dev-reset" data-dev-reset>Reset all</button>`
        + `</div>`;

    return `<div class="bd-dev-panel">${topBar}${histogram}<div class="bd-dev-body">${profileSec}${basicSec}${toneCurveSec}${colorMixerSec}${gradingSec}${detailSec}${opticsSec}${geometrySec}${effectsSec}${calibrationSec}${lensBlurSec}</div>${footer}</div>`;
}

const BUILTIN_DEV_PRESETS = [
    { id: 'natural', name: 'Natural', values: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, vibrance: 0, saturation: 0, wb_cat16: 0, color_matrix: 0, vignette: 0 } },
    { id: 'portra', name: 'Kodak Portra 400', values: { exposure: 0.25, contrast: 8, highlights: -14, shadows: 18, vibrance: 12, saturation: 4, wb_cat16: 12, color_matrix: 6, vignette: 10 } },
    { id: 'bw-classic', name: 'Tri-X B&W', bw: true, values: { exposure: 0.1, contrast: 32, highlights: -10, shadows: 12, clarity: 22, grain: 28, vignette: 18 } },
    { id: 'moody-teal', name: 'Moody Teal', values: { exposure: -0.2, contrast: 22, highlights: -24, shadows: 10, vibrance: -8, saturation: -14, wb_cat16: -22, dehaze: 16, vignette: 24 } },
    { id: 'warm-film', name: 'Warm Film', values: { exposure: 0.15, contrast: 10, highlights: -8, shadows: 14, saturation: 8, wb_cat16: 26, color_matrix: 4, grain: 14, vignette: 12 } },
];

const DEV_PRESET_KEY = 'midas.devPresets.v1';
function loadUserDevPresets() {
    try { return JSON.parse(localStorage.getItem(DEV_PRESET_KEY) || '[]'); } catch { return []; }
}
function saveUserDevPresets(list) {
    try { localStorage.setItem(DEV_PRESET_KEY, JSON.stringify(list)); } catch { }
}

/** Wires Bleed Develop panel live slider CSS vars (`--p`), numeric readouts, curve, mixer, vignette, clipping, collapsible sections, left sidebar (`Presets / Snapshots / History`), and topbar/footer actions. */
export function wireDevelopPanel(container, { getNode, doc, toast, refresh, onExit }) {
    if (!container) return;
    let compareOff = false;
    let softProofOn = false;
    let isBw = false;
    let activeMixerTab = 'hue';
    const mixerState = { hue: {}, sat: {}, lum: {} };
    const gradingState = { shadows: { x: 0, y: 0 }, midtones: { x: 0, y: 0 }, highlights: { x: 0, y: 0 } };
    const history = [];

    const readState = () => {
        const values = {};
        container.querySelectorAll('input[data-dev-kernel]').forEach(inp => {
            const k = inp.getAttribute('data-dev-kernel');
            if (k) values[k] = Number(inp.value || 0);
        });
        return { values, bw: isBw };
    };
    const applyState = (st, silent = false) => {
        if (!st) return;
        isBw = !!st.bw;
        container.querySelectorAll('[data-dev-colormode]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-dev-colormode') === (isBw ? 'bw' : 'color'));
        });
        container.querySelectorAll('input[data-dev-kernel]').forEach(inp => {
            const k = inp.getAttribute('data-dev-kernel');
            const def = k === 'lut_3d' || k === 'geo_scale' ? 100 : (k === 'cg_blending' ? 50 : 0);
            const next = st.values && Object.prototype.hasOwnProperty.call(st.values, k) ? st.values[k] : def;
            inp.value = String(next);
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(next);
            const p = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
            inp.parentElement?.style?.setProperty('--p', p.toFixed(3));
            const out = k ? container.querySelector(`[data-dev-val="${k}"]`) : null;
            if (out) {
                const sfx = inp.getAttribute('data-dev-suffix') || '';
                const step = Number(inp.step || 1);
                out.textContent = sfx ? `${Math.round(v)}${sfx}` : (Math.abs(v) < 0.005 ? '0' : (Number.isInteger(step) ? String(Math.round(v)) : v.toFixed(step < 0.05 ? 2 : 1)));
            }
        });
        updateCurve();
        applySceneFilter();
        const nd = getNode?.();
        if (nd && doc?.set) {
            const stack = Object.entries(st.values || {}).filter(([, val]) => Number(val) !== 0).map(([id, value]) => ({ id, value: Number(value) }));
            doc.set(nd, 'photoStack', stack);
        }
        if (!silent) pushHistory('Applied preset/snapshot');
    };

    const cleanupDevOverlays = () => {
        const sc = document.getElementById('scene');
        if (sc) { sc.style.filter = ''; sc.style.transform = ''; }
        document.getElementById('dev-vignette-overlay')?.remove();
        document.getElementById('dev-left-sidebar')?.remove();
        devObserver?.disconnect();
    };
    const devObserver = new MutationObserver(() => {
        if (!container.querySelector('.bd-dev-panel')) cleanupDevOverlays();
    });
    devObserver.observe(container, { childList: true });

    const applySceneFilter = () => {
        const sc = document.getElementById('scene');
        if (!sc) return;
        let vig = document.getElementById('dev-vignette-overlay');
        if (compareOff) {
            sc.style.filter = '';
            sc.style.transform = '';
            if (vig) vig.style.opacity = '0';
            return;
        }
        const val = id => Number(container.querySelector(`input[data-dev-kernel="${id}"]`)?.value || 0);
        const exp = Math.pow(2, (val('exposure') + val('highlights') * 0.004 + val('shadows') * 0.005 + val('whites') * 0.004 + val('blacks') * 0.004) * 0.25);
        const con = Math.max(0.2, 1 + (val('contrast') + val('clarity') * 0.35 + val('dehaze') * 0.4 + val('curve_highlights') * 0.2 - val('curve_shadows') * 0.2) / 100);
        const mixSat = Object.values(mixerState.sat).reduce((a, b) => a + b, 0) * 0.05;
        const mixHue = Object.values(mixerState.hue).reduce((a, b) => a + b, 0) * 0.15;
        const mixLum = Object.values(mixerState.lum).reduce((a, b) => a + b, 0) * 0.003;
        const gradeHue = (gradingState.midtones.x + gradingState.highlights.x) * 25;
        const gradeSat = Math.hypot(gradingState.shadows.x, gradingState.shadows.y) * 0.25;
        const sat = isBw ? 0 : Math.max(0, 1 + gradeSat + (val('saturation') + val('vibrance') * 0.5 + mixSat + val('cal_red_sat') * 0.15 + val('cal_green_sat') * 0.15 + val('cal_blue_sat') * 0.15) / 100);
        const temp = val('wb_cat16');
        const tint = val('color_matrix') + mixHue + gradeHue + val('cal_red_hue') * 0.15 + val('cal_green_hue') * 0.15 + val('cal_blue_hue') * 0.15;
        const parts = [
            `brightness(${Math.max(0.2, exp + mixLum).toFixed(2)})`,
            `contrast(${con.toFixed(2)})`,
            `saturate(${(softProofOn ? sat * 0.85 : sat).toFixed(2)})`,
        ];
        if (temp > 0) parts.push(`sepia(${(temp / 250).toFixed(2)})`);
        if (tint !== 0) parts.push(`hue-rotate(${(tint * 0.35).toFixed(0)}deg)`);
        sc.style.filter = parts.join(' ');

        const rot = val('geo_rotate'), scale = val('geo_scale') / 100;
        if (rot !== 0 || Math.abs(scale - 1) > 0.005) {
            sc.style.transform = `rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(2)})`;
            sc.style.transformOrigin = 'center center';
        } else {
            sc.style.transform = '';
        }

        const vignetteAmt = val('vignette');
        if (Math.abs(vignetteAmt) > 1) {
            if (!vig) {
                vig = document.createElement('div');
                vig.id = 'dev-vignette-overlay';
                vig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;transition:opacity 80ms ease;';
                document.body.appendChild(vig);
            }
            const alpha = Math.min(0.65, Math.abs(vignetteAmt) / 130).toFixed(2);
            vig.style.background = vignetteAmt > 0
                ? `radial-gradient(circle at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${alpha}) 100%)`
                : `radial-gradient(circle at center, rgba(255,255,255,0) 45%, rgba(255,255,255,${alpha}) 100%)`;
            vig.style.opacity = '1';
        } else if (vig) {
            vig.style.opacity = '0';
        }
    };

    const updateCurve = () => {
        const pathEl = container.querySelector('[data-dev-curve-path]');
        if (!pathEl) return;
        const val = id => Number(container.querySelector(`input[data-dev-kernel="${id}"]`)?.value || 0);
        const hi = val('curve_highlights'), li = val('curve_lights'), dk = val('curve_darks'), sh = val('curve_shadows');
        const y1 = Math.max(4, Math.min(116, 90 - dk * 0.25 - sh * 0.15));
        const y2 = Math.max(4, Math.min(116, 30 - li * 0.25 - hi * 0.15));
        pathEl.setAttribute('d', `M0,120 C50,${y1.toFixed(1)} 150,${y2.toFixed(1)} 200,0`);
    };

    // Mount floating Bleed-styled Develop left sidebar (Presets / Snapshots / History)
    document.getElementById('dev-left-sidebar')?.remove();
    const sidebar = document.createElement('aside');
    sidebar.id = 'dev-left-sidebar';
    sidebar.style.cssText = 'position:fixed;left:64px;top:44px;bottom:72px;width:220px;background:var(--bd-bg-1,#fff);border:1px solid var(--bd-border-1,#e5e5e5);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,0.08);display:flex;flex-direction:column;overflow:hidden;z-index:22;font:var(--bd-text-small,12px/1.4 Inter,sans-serif);color:var(--bd-fg-1,#18181b);';
    let sideTab = 'presets';
    const pushHistory = label => {
        history.unshift({ label, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), state: readState() });
        if (history.length > 25) history.pop();
        if (sideTab === 'history') renderSidebar();
    };
    const renderSidebar = () => {
        const node = getNode?.();
        const userPresets = loadUserDevPresets();
        const allPresets = [...BUILTIN_DEV_PRESETS, ...userPresets];
        const snaps = Array.isArray(node?.developSnapshots) ? node.developSnapshots : [];
        let body = '';
        if (sideTab === 'presets') {
            body = `<div style="display:flex;flex-direction:column;gap:4px">`
                + `<button type="button" class="bd-btn-outline" style="width:100%;margin-bottom:4px" data-dev-save-preset>+ Save preset</button>`
                + allPresets.map(p => `<div style="display:flex;align-items:center;gap:4px"><button type="button" class="bd-btn-soft" style="flex:1;text-align:left;padding:5px 8px;justify-content:flex-start" data-dev-apply-preset="${escAttr(p.id)}">${escAttr(p.name)}</button>${userPresets.some(u => u.id === p.id) ? `<button type="button" class="ui-icon-button small" data-dev-del-preset="${escAttr(p.id)}" aria-label="Delete preset">${icon('close', 12)}</button>` : ''}</div>`).join('')
                + `</div>`;
        } else if (sideTab === 'snapshots') {
            body = `<div style="display:flex;flex-direction:column;gap:4px">`
                + `<button type="button" class="bd-btn-outline" style="width:100%;margin-bottom:4px" data-dev-add-snap>+ Capture snapshot</button>`
                + (snaps.length
                    ? snaps.map((s, i) => `<div style="display:flex;align-items:center;gap:4px"><button type="button" class="bd-btn-soft" style="flex:1;text-align:left;padding:5px 8px" data-dev-load-snap="${i}">${escAttr(s.name)}</button><button type="button" class="ui-icon-button small" data-dev-del-snap="${i}" aria-label="Delete snapshot">${icon('close', 12)}</button></div>`).join('')
                    : `<div class="empty-state" style="padding:12px 4px">No snapshots yet.</div>`)
                + `</div>`;
        } else {
            body = history.length
                ? `<div style="display:flex;flex-direction:column;gap:4px">` + history.map((h, i) => `<button type="button" class="bd-btn-soft" style="text-align:left;padding:5px 8px;display:flex;justify-content:space-between;gap:6px" data-dev-hist-idx="${i}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escAttr(h.label)}</span><span style="opacity:0.55;font-size:10px">${escAttr(h.at)}</span></button>`).join('') + `</div>`
                : `<div class="empty-state" style="padding:12px 4px">Move a slider to record history.</div>`;
        }
        sidebar.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:6px;border-bottom:1px solid var(--bd-border-1,#e5e5e5)">`
            + [['presets', 'Presets'], ['snapshots', 'Snapshots'], ['history', 'History']].map(([k, l]) => `<button type="button" class="bd-btn-soft${sideTab === k ? ' active' : ''}" style="font-size:11px;padding:4px 2px;${sideTab === k ? 'background:var(--bd-bg-3,#e5e7eb);font-weight:600;' : ''}" data-dev-side-tab="${k}">${l}</button>`).join('')
            + `</div><div style="flex:1;overflow-y:auto;padding:8px">${body}</div>`;

        sidebar.querySelectorAll('[data-dev-side-tab]').forEach(b => b.addEventListener('click', () => { sideTab = b.getAttribute('data-dev-side-tab'); renderSidebar(); }));
        sidebar.querySelector('[data-dev-save-preset]')?.addEventListener('click', () => {
            const list = loadUserDevPresets();
            const id = 'user-' + Date.now();
            const name = `Preset ${list.length + 1}`;
            const st = readState();
            list.push({ id, name, bw: st.bw, values: st.values });
            saveUserDevPresets(list);
            toast?.(`Saved preset "${name}".`);
            renderSidebar();
        });
        sidebar.querySelectorAll('[data-dev-apply-preset]').forEach(b => b.addEventListener('click', () => {
            const id = b.getAttribute('data-dev-apply-preset');
            const p = [...BUILTIN_DEV_PRESETS, ...loadUserDevPresets()].find(x => x.id === id);
            if (p) { applyState(p, false); toast?.(`Preset: ${p.name}`); }
        }));
        sidebar.querySelectorAll('[data-dev-del-preset]').forEach(b => b.addEventListener('click', () => {
            const id = b.getAttribute('data-dev-del-preset');
            saveUserDevPresets(loadUserDevPresets().filter(x => x.id !== id));
            renderSidebar();
        }));
        sidebar.querySelector('[data-dev-add-snap]')?.addEventListener('click', () => {
            const nd = getNode?.();
            if (!nd || !doc?.set) { toast?.('Select a layer first.'); return; }
            const next = [...(Array.isArray(nd.developSnapshots) ? nd.developSnapshots : []), { name: `Snapshot ${(nd.developSnapshots?.length || 0) + 1}`, ...readState() }];
            doc.set(nd, 'developSnapshots', next);
            toast?.('Snapshot captured.');
            renderSidebar();
        });
        sidebar.querySelectorAll('[data-dev-load-snap]').forEach(b => b.addEventListener('click', () => {
            const nd = getNode?.();
            const s = nd?.developSnapshots?.[Number(b.getAttribute('data-dev-load-snap'))];
            if (s) { applyState(s, false); toast?.(`Restored ${s.name}.`); }
        }));
        sidebar.querySelectorAll('[data-dev-del-snap]').forEach(b => b.addEventListener('click', () => {
            const nd = getNode?.();
            const idx = Number(b.getAttribute('data-dev-del-snap'));
            if (nd && doc?.set) {
                doc.set(nd, 'developSnapshots', (nd.developSnapshots || []).filter((_, i) => i !== idx));
                renderSidebar();
            }
        }));
        sidebar.querySelectorAll('[data-dev-hist-idx]').forEach(b => b.addEventListener('click', () => {
            const item = history[Number(b.getAttribute('data-dev-hist-idx'))];
            if (item) { applyState(item.state, true); toast?.(`Jumped to "${item.label}".`); }
        }));
    };
    document.body.appendChild(sidebar);
    renderSidebar();

    container.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        const update = () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            const p = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
            inp.parentElement?.style?.setProperty('--p', p.toFixed(3));
            const id = inp.getAttribute('data-dev-kernel');
            const out = id ? container.querySelector(`[data-dev-val="${id}"]`) : null;
            if (out) {
                const sfx = inp.getAttribute('data-dev-suffix') || '';
                const step = Number(inp.step || 1);
                out.textContent = sfx ? `${Math.round(v)}${sfx}` : (Math.abs(v) < 0.005 ? '0' : (Number.isInteger(step) ? String(Math.round(v)) : v.toFixed(step < 0.05 ? 2 : 1)));
            }
            if (id && id.startsWith('curve_')) updateCurve();
            if (id && id.startsWith('mix_')) mixerState[activeMixerTab][id] = v;
            applySceneFilter();
        };
        inp.addEventListener('input', update);
        inp.addEventListener('change', () => {
            const lbl = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-lbl')?.textContent || 'Adjust';
            pushHistory(`${lbl}: ${inp.value}`);
        });
    });
    container.querySelectorAll('.bd-dev-sec-title').forEach(el => {
        el.addEventListener('click', () => el.closest('.bd-dev-section')?.classList.toggle('collapsed'));
    });
    container.querySelectorAll('.bd-histogram-clip').forEach(btn => {
        btn.addEventListener('click', () => {
            const on = btn.getAttribute('aria-pressed') === 'true';
            btn.setAttribute('aria-pressed', String(!on));
        });
    });
    container.querySelectorAll('[data-dev-colormode]').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('[data-dev-colormode]').forEach(b => b.classList.toggle('active', b === btn));
            isBw = btn.getAttribute('data-dev-colormode') === 'bw';
            applySceneFilter();
            pushHistory(isBw ? 'Black & White' : 'Color mode');
            toast?.(isBw ? 'Black and white profile' : 'Color profile');
        });
    });
    container.querySelectorAll('[data-dev-curve-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('[data-dev-curve-tab]').forEach(b => b.classList.toggle('active', b === btn));
            const tab = btn.getAttribute('data-dev-curve-tab') || 'regions';
            const path = container.querySelector('[data-dev-curve-path]');
            const strokes = { r: '#ef4444', g: '#22c55e', b: '#3b82f6' };
            if (path) path.setAttribute('stroke', strokes[tab] || 'currentColor');
        });
    });
    container.querySelectorAll('[data-dev-mixer-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('[data-dev-mixer-tab]').forEach(b => b.classList.toggle('active', b === btn));
            activeMixerTab = btn.getAttribute('data-dev-mixer-tab') || 'hue';
            container.querySelectorAll('input[data-dev-kernel^="mix_"]').forEach(inp => {
                const k = inp.getAttribute('data-dev-kernel');
                const v = mixerState[activeMixerTab][k] ?? 0;
                inp.value = String(v);
                const p = (v + 100) / 200;
                inp.parentElement?.style?.setProperty('--p', p.toFixed(3));
                const out = container.querySelector(`[data-dev-val="${k}"]`);
                if (out) out.textContent = String(Math.round(v));
            });
            applySceneFilter();
        });
    });
    container.querySelectorAll('[data-dev-upright]').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('[data-dev-upright]').forEach(b => b.classList.toggle('active', b === btn));
            const mode = btn.getAttribute('data-dev-upright');
            const presets = {
                off: { geo_vertical: 0, geo_horizontal: 0, geo_rotate: 0, geo_scale: 100 },
                auto: { geo_vertical: 0, geo_horizontal: 0, geo_rotate: 0.6, geo_scale: 104 },
                level: { geo_vertical: 0, geo_horizontal: 0, geo_rotate: -0.8, geo_scale: 103 },
                vert: { geo_vertical: 8, geo_horizontal: 0, geo_rotate: 0, geo_scale: 106 },
                full: { geo_vertical: 6, geo_horizontal: -4, geo_rotate: 0.5, geo_scale: 108 },
            };
            const vals = presets[mode] || presets.off;
            Object.entries(vals).forEach(([k, v]) => {
                const inp = container.querySelector(`input[data-dev-kernel="${k}"]`);
                if (inp) { inp.value = String(v); inp.dispatchEvent(new Event('input', { bubbles: true })); }
            });
            pushHistory(`Upright: ${mode}`);
        });
    });
    container.querySelectorAll('[data-cg-wheel]').forEach(wheel => {
        const puck = wheel.querySelector('.bd-cg-puck');
        const zone = wheel.getAttribute('data-cg-wheel') || 'midtones';
        const movePuck = ev => {
            const r = wheel.getBoundingClientRect();
            const dx = ev.clientX - (r.left + r.width / 2);
            const dy = ev.clientY - (r.top + r.height / 2);
            const maxR = r.width / 2 - 6;
            const d = Math.hypot(dx, dy);
            const k = d > maxR ? maxR / d : 1;
            const nx = (dx * k) / Math.max(1, maxR), ny = (dy * k) / Math.max(1, maxR);
            gradingState[zone] = { x: nx, y: ny };
            if (puck) puck.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
            applySceneFilter();
        };
        wheel.addEventListener('pointerdown', ev => {
            wheel.setPointerCapture?.(ev.pointerId);
            movePuck(ev);
            const onMove = e => movePuck(e);
            const onUp = () => { wheel.removeEventListener('pointermove', onMove); wheel.removeEventListener('pointerup', onUp); };
            wheel.addEventListener('pointermove', onMove);
            wheel.addEventListener('pointerup', onUp);
        });
    });
    container.querySelector('[data-dev-compare]')?.addEventListener('click', e => {
        compareOff = !compareOff;
        e.currentTarget.classList.toggle('active', compareOff);
        applySceneFilter();
        toast?.(compareOff ? 'Showing original (Before).' : 'Showing edited (After).');
    });
    container.querySelector('[data-dev-backdrop]')?.addEventListener('click', () => {
        document.body.classList.toggle('dev-backdrop-dark');
        toast?.('Develop backdrop toggled.');
    });
    container.querySelector('[data-dev-softproof]')?.addEventListener('click', e => {
        softProofOn = !softProofOn;
        e.currentTarget.classList.toggle('active', softProofOn);
        applySceneFilter();
        toast?.(softProofOn ? 'Soft proof enabled.' : 'Soft proof disabled.');
    });
    container.querySelectorAll('[data-dev-tool]').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('[data-dev-tool]').forEach(b => b.classList.toggle('active', b === btn));
        });
    });
    container.querySelector('[data-dev-auto]')?.addEventListener('click', () => {
        const vals = { exposure: 0.15, contrast: 12, highlights: -16, shadows: 22, whites: 8, blacks: -6 };
        Object.entries(vals).forEach(([k, v]) => {
            const inp = container.querySelector(`input[data-dev-kernel="${k}"]`);
            if (inp) { inp.value = String(v); inp.dispatchEvent(new Event('input', { bubbles: true })); }
        });
        pushHistory('Auto tone');
        toast?.('Auto tone applied.');
    });
    container.querySelector('[data-dev-cancel]')?.addEventListener('click', () => { cleanupDevOverlays(); onExit?.(); });
    container.querySelector('[data-dev-done]')?.addEventListener('click', () => { cleanupDevOverlays(); toast?.('Develop edits applied.'); onExit?.(); });
    container.querySelector('[data-dev-copy]')?.addEventListener('click', () => {
        try { navigator.clipboard?.writeText(JSON.stringify(readState())); } catch { }
        toast?.('Develop adjustments copied.');
    });
    container.querySelector('[data-dev-reset]')?.addEventListener('click', () => {
        isBw = false; compareOff = false; softProofOn = false;
        container.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
            const k = inp.getAttribute('data-dev-kernel');
            const def = k === 'lut_3d' || k === 'geo_scale' ? '100' : (k === 'cg_blending' ? '50' : '0');
            inp.value = def;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const vig = document.getElementById('dev-vignette-overlay'); if (vig) vig.style.opacity = '0';
        const sc = document.getElementById('scene'); if (sc) { sc.style.filter = ''; sc.style.transform = ''; }
        const node = getNode?.();
        if (node && doc?.set) { doc.set(node, 'photoStack', []); refresh?.(); }
        pushHistory('Reset all');
        toast?.('All adjustments reset.');
    });
}
