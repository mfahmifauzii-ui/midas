// Tahap B modals (Font Studio, Layer States / Comps, DocUnit selector, Image Trace).
// Kept outside midas.js to keep the engine lean and reuse Studio shared primitives.
import { searchFontsByVibe, suggestPairings } from './fontStudio.js';
import { DOC_UNITS, formatUnit } from './units.js';
import { icon } from './uiIcons.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const TRACE_PRESETS = [
    ['logo-bw', 'Logo B&W', 128, 2],
    ['high-photo', 'High-fidelity photo', 128, 64],
    ['low-photo', 'Low-fidelity photo', 128, 24],
    ['3-colors', '3 colors', 128, 3],
    ['6-colors', '6 colors', 128, 6],
    ['16-colors', '16 colors', 128, 16],
    ['gray', 'Shades of gray', 128, 12],
    ['silhouette', 'Silhouette', 128, 2],
    ['line-art', 'Line art', 160, 2],
    ['tech', 'Technical drawing', 160, 2],
];

/**
 * Pure helper: computes binary trace foreground/edge counts on RGBA8 data.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @param {number} w
 * @param {number} h
 * @param {number} threshold
 */
export function computeTraceStats(rgba, w, h, threshold = 128) {
    const mask = new Uint8Array(w * h);
    let fg = 0;
    for (let i = 0, p = 0; p < w * h && i + 3 < rgba.length; i += 4, p++) {
        const luma = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
        if (rgba[i + 3] > 127 && luma < threshold) { mask[p] = 1; fg++; }
    }
    let edges = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const p = y * w + x;
            if (!mask[p]) continue;
            if (x === 0 || y === 0 || x + 1 === w || y + 1 === h || !mask[p - 1] || !mask[p + 1] || !mask[p - w] || !mask[p + w]) edges++;
        }
    }
    return { fg, edges };
}

export function openFontStudioModal({ modal, closeModal, onApplyFont, currentFamily = 'Inter' }) {
    const categories = ['All', 'sans-serif', 'serif', 'display', 'monospace', 'handwriting'];
    const quickVibes = ['editorial', 'modern', 'warm', 'tech', 'minimal', 'bold', 'geometric'];
    let activeCat = 'All';
    let viewMode = 'list';
    let sampleText = 'The quick brown fox jumps over the lazy dog';
    let sampleSize = 22;

    const closeWithCleanup = () => {
        document.getElementById('modal')?.classList.remove('modal-fs');
        closeModal?.();
    };

    modal(`<div class="bd-fs-head">`
        + `<h2 class="bd-fs-title">Font Studio</h2>`
        + `<input id="fs-query" class="bd-fs-search" placeholder="Search fonts or feeling (e.g. warm editorial, tech mono)…" autocomplete="off" spellcheck="false">`
        + `<button type="button" class="ui-icon-button small" id="fs-close" aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-fs-bar">`
        + `<div class="bd-fs-tabs" role="tablist">`
        + `<button type="button" class="bd-fs-tab active" data-fs-view="list">List</button>`
        + `<button type="button" class="bd-fs-tab" data-fs-view="grid">Grid</button>`
        + `</div>`
        + `<input id="fs-sample" class="bd-fs-sample" value="${esc(sampleText)}" placeholder="Type preview text…" aria-label="Preview text">`
        + `<label class="bd-fs-size"><div class="bd-slider" style="--p:${((sampleSize - 14) / 30).toFixed(3)};--o:0"><div class="bd-slider-track"></div><div class="bd-slider-knob"></div><input type="range" id="fs-size" min="14" max="44" step="1" value="${sampleSize}" aria-label="Preview size"></div><span id="fs-size-val">${sampleSize}px</span></label>`
        + `<label class="bd-fs-overused"><input type="checkbox" id="fs-hide-overused">Hide overused</label>`
        + `<span class="bd-fs-count" id="fs-count"></span>`
        + `</div>`
        + `<div class="bd-fs-body">`
        + `<aside class="bd-fs-rail">`
        + `<div class="bd-fs-group"><div class="bd-fs-group-head">Category</div><div class="bd-fs-chips">${categories.map(c => `<button type="button" class="bd-fs-chip${c === activeCat ? ' active' : ''}" data-fs-cat="${esc(c)}">${esc(c === 'All' ? 'All' : c)}</button>`).join('')}</div></div>`
        + `<div class="bd-fs-group"><div class="bd-fs-group-head">Vibe</div><div class="bd-fs-chips">${quickVibes.map(v => `<button type="button" class="bd-fs-chip" data-fs-vibe="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>`
        + `</aside>`
        + `<div class="bd-fs-main"><div id="fs-results" class="bd-fs-results" data-view="list"></div></div>`
        + `</div>`
        + `<div class="bd-fs-foot">`
        + `<div class="bd-fs-pairs" id="fs-pairs"></div>`
        + `<button type="button" class="cmp-btn" id="fs-close-foot">Close</button>`
        + `</div>`);

    const modalEl = document.getElementById('modal');
    modalEl?.classList.add('modal-fs');

    const observer = new MutationObserver(() => {
        if (!document.getElementById('fs-results')) {
            modalEl?.classList.remove('modal-fs');
            observer.disconnect();
        }
    });
    if (modalEl) observer.observe(modalEl, { childList: true });

    const render = () => {
        const q = document.querySelector('#fs-query')?.value || '';
        const hideOverused = Boolean(document.querySelector('#fs-hide-overused')?.checked);
        const all = searchFontsByVibe(q, { hideOverused });
        const list = activeCat === 'All' ? all : all.filter(f => String(f.category || '').toLowerCase() === activeCat);
        const countEl = document.querySelector('#fs-count');
        if (countEl) countEl.textContent = `${list.length} fonts`;
        const box = document.querySelector('#fs-results');
        if (box) {
            box.dataset.view = viewMode;
            box.innerHTML = list.map(f => `<button class="bd-fs-card" type="button" data-fs-pick="${esc(f.family)}">`
                + `<div class="bd-fs-card-meta"><b>${esc(f.family)}</b><span>${esc(f.category)}${f.vibes?.length ? ' · ' + esc(f.vibes.slice(0, 3).join(', ')) : ''}</span></div>`
                + `<div class="bd-fs-specimen" style="font-family:'${esc(f.family)}', sans-serif;font-size:${sampleSize}px">${esc(sampleText || f.family)}</div>`
                + `</button>`).join('') || '<div class="empty-state">No matching fonts.</div>';
            box.querySelectorAll('[data-fs-pick]').forEach(btn => {
                btn.addEventListener('click', () => {
                    onApplyFont?.(btn.getAttribute('data-fs-pick'));
                    closeWithCleanup();
                });
            });
        }
        const pairs = suggestPairings(currentFamily);
        const pEl = document.querySelector('#fs-pairs');
        if (pEl) {
            pEl.innerHTML = `<span class="bd-fs-pairs-lbl">Pairings for <b>${esc(currentFamily)}</b>:</span>`
                + pairs.map(p => `<button type="button" class="bd-fs-chip" data-fs-pair="${esc(p.family)}">${esc(p.family)}</button>`).join('');
            pEl.querySelectorAll('[data-fs-pair]').forEach(btn => {
                btn.addEventListener('click', () => {
                    onApplyFont?.(btn.getAttribute('data-fs-pair'));
                    closeWithCleanup();
                });
            });
        }
    };

    document.querySelector('#fs-close')?.addEventListener('click', closeWithCleanup);
    document.querySelector('#fs-close-foot')?.addEventListener('click', closeWithCleanup);
    document.querySelector('#fs-query')?.addEventListener('input', render);
    document.querySelector('#fs-hide-overused')?.addEventListener('change', render);
    document.querySelector('#fs-sample')?.addEventListener('input', e => {
        sampleText = e.target.value;
        render();
    });
    document.querySelector('#fs-size')?.addEventListener('input', e => {
        sampleSize = Number(e.target.value) || 22;
        e.target.parentElement?.style?.setProperty('--p', Math.max(0, Math.min(1, (sampleSize - 14) / 30)).toFixed(3));
        const lbl = document.querySelector('#fs-size-val');
        if (lbl) lbl.textContent = `${sampleSize}px`;
        document.querySelectorAll('#fs-results .bd-fs-specimen').forEach(el => {
            el.style.fontSize = `${sampleSize}px`;
        });
    });
    document.querySelectorAll('[data-fs-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            viewMode = btn.getAttribute('data-fs-view');
            document.querySelectorAll('[data-fs-view]').forEach(b => b.classList.toggle('active', b === btn));
            const box = document.querySelector('#fs-results');
            if (box) box.dataset.view = viewMode;
        });
    });
    document.querySelectorAll('[data-fs-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
            activeCat = btn.getAttribute('data-fs-cat');
            document.querySelectorAll('[data-fs-cat]').forEach(b => b.classList.toggle('active', b === btn));
            render();
        });
    });
    document.querySelectorAll('[data-fs-vibe]').forEach(btn => {
        btn.addEventListener('click', () => {
            const qEl = document.querySelector('#fs-query');
            if (qEl) { qEl.value = btn.getAttribute('data-fs-vibe'); render(); }
        });
    });
    render();
}

export function openLayerStatesModal({ modal, doc, transaction, refresh, toast }) {
    const states = Array.isArray(doc.data.layerStates) ? doc.data.layerStates : (doc.data.layerStates = []);
    const renderList = () => {
        const box = document.querySelector('#ls-list');
        if (!box) return;
        box.innerHTML = states.length
            ? states.map((s, i) => `<div class="inspector-section" style="display:flex;justify-content:space-between;align-items:center;padding:8px"><span><b>${esc(s.name)}</b> <small style="opacity:.6">(${Object.keys(s.poses || {}).length} layers)</small></span><div style="display:flex;gap:6px"><button class="cmp-btn" data-ls-apply="${i}">Restore</button><button class="cmp-btn" data-ls-del="${i}">Delete</button></div></div>`).join('')
            : '<div class="empty-state">No saved layer states yet.</div>';
        box.querySelectorAll('[data-ls-apply]').forEach(btn => {
            btn.addEventListener('click', () => {
                const st = states[Number(btn.getAttribute('data-ls-apply'))];
                if (!st) return;
                transaction(`Restore layer state: ${st.name}`, () => {
                    for (const n of doc.page?.nodes || []) {
                        const pose = st.poses?.[n.id];
                        if (!pose) continue;
                        doc.set(n, 'visible', pose.visible);
                        doc.set(n, 'x', pose.x);
                        doc.set(n, 'y', pose.y);
                        doc.set(n, 'opacity', pose.opacity);
                    }
                });
                refresh();
                toast(`Restored "${st.name}"`);
            });
        });
        box.querySelectorAll('[data-ls-del]').forEach(btn => {
            btn.addEventListener('click', () => {
                states.splice(Number(btn.getAttribute('data-ls-del')), 1);
                renderList();
            });
        });
    };
    modal(`<h3 style="margin:0 0 8px">Layer States</h3>`
        + `<div style="display:flex;gap:8px;margin-bottom:10px"><input id="ls-name" class="cmp-input" style="flex:1" placeholder="State name (e.g. Hover view)…"><button class="cmp-btn primary" id="ls-save">Save</button></div>`
        + `<div id="ls-list" style="display:grid;gap:6px;max-height:240px;overflow:auto"></div>`
        + `<div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="cmp-btn" data-close-modal>Close</button></div>`);
    document.querySelector('#ls-save')?.addEventListener('click', () => {
        const name = document.querySelector('#ls-name')?.value?.trim() || `State ${states.length + 1}`;
        const poses = {};
        for (const n of doc.page?.nodes || []) {
            poses[n.id] = { visible: n.visible !== false, x: n.x || 0, y: n.y || 0, opacity: n.opacity ?? 1 };
        }
        states.push({ id: `ls_${Date.now().toString(36)}`, name, poses });
        document.querySelector('#ls-name').value = '';
        renderList();
        toast(`Saved layer state "${name}"`);
    });
    renderList();
}

export function openDocUnitsModal({ modal, closeModal, currentUnit = 'px', samplePx = 100, onSelectUnit }) {
    const btns = DOC_UNITS.map(u => `<button class="cmp-btn${u === currentUnit ? ' primary' : ''}" type="button" data-du-pick="${u}">${u.toUpperCase()} (${formatUnit(samplePx, u)})</button>`).join('');
    modal(`<h3 style="margin:0 0 8px">Document Units</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">${btns}</div><div style="display:flex;justify-content:flex-end"><button class="cmp-btn" data-close-modal>Close</button></div>`);
    document.querySelectorAll('[data-du-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
            onSelectUnit?.(btn.getAttribute('data-du-pick'));
            closeModal();
        });
    });
}

export function openImageTraceModal({ modal, node, toast }) {
    const opts = TRACE_PRESETS.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join('');
    modal(`<h3 style="margin:0 0 8px">Image Trace</h3>`
        + `<div class="cmp-props">`
        + `<div class="cmp-prop2"><span class="small-label">Preset</span><div class="cmp-ctl"><select id="tr-preset" class="cmp-input">${opts}</select></div></div>`
        + `<div class="cmp-prop2"><span class="small-label">Threshold</span><div class="bd-tr-slider"><div class="bd-slider" style="--p:${((128 - 1) / 253).toFixed(3)};--o:0"><div class="bd-slider-track"></div><div class="bd-slider-knob"></div><input id="tr-thresh" type="range" min="1" max="254" value="128" aria-label="Threshold"></div><span class="bd-dev-val" id="tr-thresh-val">128</span></div></div>`
        + `</div>`
        + `<div class="small-label" id="tr-stats" style="margin:10px 0">Select an image layer to compute trace stats.</div>`
        + `<div style="display:flex;justify-content:flex-end;gap:8px"><button class="cmp-btn" data-close-modal>Close</button><button class="cmp-btn primary" id="tr-run">Preview trace</button></div>`);
    const updateStats = () => {
        const fill = (Array.isArray(node?.fills) ? node.fills : []).find(f => f?.type === 'image' && f.imageEl?.complete && f.imageEl.naturalWidth > 0);
        const stEl = document.querySelector('#tr-stats');
        if (!fill || !stEl) return;
        const c = document.createElement('canvas');
        const w = c.width = Math.min(128, fill.imageEl.naturalWidth);
        const h = c.height = Math.min(128, fill.imageEl.naturalHeight);
        const g = c.getContext('2d');
        g.drawImage(fill.imageEl, 0, 0, w, h);
        const thresh = Number(document.querySelector('#tr-thresh')?.value || 128);
        const s = computeTraceStats(g.getImageData(0, 0, w, h).data, w, h, thresh);
        stEl.textContent = `Preview (${w}×${h}): ${s.fg} foreground px, ${s.edges} contour edge px`;
    };
    document.querySelector('#tr-thresh')?.addEventListener('input', e => {
        const v = Number(e.target.value || 128);
        e.target.parentElement?.style?.setProperty('--p', Math.max(0, Math.min(1, (v - 1) / 253)).toFixed(3));
        const out = document.querySelector('#tr-thresh-val');
        if (out) out.textContent = String(Math.round(v));
        updateStats();
    });
    document.querySelector('#tr-preset')?.addEventListener('change', e => {
        const p = TRACE_PRESETS.find(x => x[0] === e.target.value);
        if (p && document.querySelector('#tr-thresh')) document.querySelector('#tr-thresh').value = String(p[2]);
        updateStats();
    });
    document.querySelector('#tr-run')?.addEventListener('click', () => {
        updateStats();
        toast('Image trace preview updated.');
    });
    updateStats();
}
