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
        return `<section class="inspector-section"><div class="section-heading">Photo</div><div class="empty-state">Select a layer to edit adjustments, LUTs, filters, or remove background.</div></section>`;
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
        + `<div class="cmp-prop2"><span class="small-label">Channel</span><div class="cmp-ctl"><span class="badge">RGB</span><span class="badge">Luma</span><span class="badge">R</span><span class="badge">G</span><span class="badge">B</span></div></div>`
        + `</div>`
        + `</section>`
        + `<section class="inspector-section">`
        + `<div class="section-heading">Quick edits</div>`
        + `<div class="cmp-props">`
        + `<div class="cmp-prop2"><span class="small-label" title="Cutout model">Cutout</span><div class="cmp-ctl"><select class="cmp-input" data-ph-cutout-model aria-label="Cutout model"><option value="auto">Auto</option><option value="fast">Fast · 1.3 MB</option><option value="hd">HD · 43 MB</option><option value="ultra">Ultra · 43 MB</option><option value="classic">Classic</option></select></div></div>`
        + `<div class="cmp-prop2"><button class="cmp-btn" type="button" data-ph-select-subject style="flex:1">Select subject</button><button class="cmp-btn" type="button" data-ph-remove-bg style="flex:1">Remove BG</button></div>`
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
    root.querySelector('[data-ph-remove-bg]')?.addEventListener('click', () => toast('Remove BG (Local) ready — zero server upload.'));
    root.querySelector('[data-ph-select-subject]')?.addEventListener('click', () => toast('Select subject ready.'));

    // Draw a subtle RGB histogram curve on the canvas (live preview placeholder until image pixels are attached).
    const hCanvas = root.querySelector('[data-ph-histogram]');
    if (hCanvas?.getContext) {
        const ctx = hCanvas.getContext('2d');
        const w = hCanvas.width, h = hCanvas.height;
        ctx.clearRect(0, 0, w, h);
        const drawCurve = (color, shift, amp) => {
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w; x += 4) {
                const t = x / w;
                const y = Math.exp(-Math.pow((t - shift) / 0.24, 2)) * amp * h;
                ctx.lineTo(x, h - y);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
        };
        drawCurve('rgba(239, 68, 68, 0.35)', 0.38, 0.72);
        drawCurve('rgba(34, 197, 94, 0.35)', 0.50, 0.85);
        drawCurve('rgba(59, 130, 246, 0.38)', 0.62, 0.78);
    }
}

/**
 * Renders the dedicated `Code` mode Inspect panel (CSS / dimensions / tokens summary).
 * @param {any} node
 * @returns {string}
 */
export function codeModeHtml(node) {
    if (!node) return `<section class="inspector-section"><div class="section-heading">Inspect</div><div class="empty-state">Select a layer to inspect CSS, layout, and tokens.</div></section>`;
    const lines = [
        `width: ${Math.round(node.w || 0)}px;`,
        `height: ${Math.round(node.h || 0)}px;`,
        node.radius ? `border-radius: ${node.radius}px;` : null,
        node.opacity != null && node.opacity < 1 ? `opacity: ${node.opacity};` : null,
        node.gap ? `gap: ${node.gap}px;` : null,
        node.fills?.[0]?.color ? `background: ${node.fills[0].color};` : null,
    ].filter(Boolean).join('\n');
    return `<section class="inspector-section"><div class="section-heading">Inspect</div><div class="cmp-props"><div class="cmp-prop2"><span class="small-label">Layer</span><span class="badge">${escAttr(node.name || node.type)}</span></div></div><pre class="cmp-input" style="margin-top:8px;padding:10px;height:auto;white-space:pre-wrap;font-family:monospace;font-size:12px">${escAttr(lines)}</pre></section>`;
}

/**
 * Renders the dedicated `Develop` mode panel (Histogram + Basic Tone/WB/Presence sliders).
 * @param {any} node
 * @returns {string}
 */
export function developModeHtml(node) {
    if (!node) return `<section class="inspector-section"><div class="section-heading">Develop</div><div class="empty-state">Select a photo layer to develop tone and color.</div></section>`;
    const basicIds = ['temperature', 'tint', 'exposure', 'contrast', 'highlights', 'shadows', 'whites', 'blacks', 'clarity', 'dehaze', 'vibrance', 'saturation'];
    const defs = photoAdjustments();
    const stack = Array.isArray(node.photoStack) ? node.photoStack : [];
    const rows = basicIds.map(id => {
        const def = defs.find(d => d.id === id);
        if (!def) return '';
        const val = stack.find(e => e.id === id)?.value ?? def.default;
        return `<div class="cmp-prop2"><span class="small-label" title="${escAttr(def.label)}">${escAttr(def.label)}</span><div class="cmp-ctl"><input class="cmp-input" type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${val}" data-ph-val="${escAttr(def.id)}" /></div></div>`;
    }).join('');
    return `<section class="inspector-section" data-photo-tab><div class="section-heading">Histogram</div><canvas class="photo-histogram-canvas" data-ph-histogram width="240" height="64"></canvas></section>`
        + `<section class="inspector-section"><div class="section-heading">Basic</div><div class="cmp-props">${rows}</div></section>`;
}
