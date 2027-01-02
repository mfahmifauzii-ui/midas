// Bleed Photo mode dialogs wired to real document state & brush configuration.
import { icon } from './uiIcons.js';
import { bdSliderRow } from './photoShaderPanel.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function wireSliders(root) {
    root?.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
            const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
            if (out) {
                const sfx = inp.getAttribute('data-dev-suffix') || '';
                out.textContent = sfx ? `${Math.round(v)}${sfx}` : String(Math.round(v));
            }
        });
    });
}

export function openRefineEdgeModal({ modal, closeModal, node, doc, refresh, toast }) {
    const cur = node?.refineEdge || { view: 'ants', radius: 2, smart: true, smooth: 0, feather: 0, contrast: 0, shift: 0, clean: 0 };
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Refine edge</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-5" style="margin:0 0 10px">`
        + ['Ants', 'Red', 'Black', 'White', 'Mask'].map(l => `<button type="button" class="${l.toLowerCase() === cur.view ? 'active' : ''}" data-re-view="${l.toLowerCase()}">${l}</button>`).join('')
        + `</div>`
        + bdSliderRow({ id: 're_radius', label: 'Radius', min: 0, max: 64, step: 0.5, val: cur.radius, bipolar: false, suffix: 'px' })
        + `<label class="checkbox-row" style="margin:4px 0"><input type="checkbox" id="re-smart"${cur.smart ? ' checked' : ''}> Smart radius</label>`
        + bdSliderRow({ id: 're_smooth', label: 'Smooth', min: 0, max: 50, step: 1, val: cur.smooth, bipolar: false })
        + bdSliderRow({ id: 're_feather', label: 'Feather', min: 0, max: 100, step: 0.5, val: cur.feather, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 're_contrast', label: 'Contrast', min: 0, max: 100, step: 1, val: cur.contrast, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 're_shift', label: 'Shift edge', min: -100, max: 100, step: 1, val: cur.shift, suffix: '%' })
        + bdSliderRow({ id: 're_clean', label: 'Clean color', min: 0, max: 100, step: 1, val: cur.clean, bipolar: false, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="re-apply">Apply</button></div>`);
    const root = document.getElementById('modal');
    wireSliders(root);
    let view = cur.view;
    root?.querySelectorAll('[data-re-view]').forEach(btn => btn.addEventListener('click', () => {
        view = btn.dataset.reView;
        root.querySelectorAll('[data-re-view]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('re-apply')?.addEventListener('click', () => {
        const g = id => Number(root?.querySelector(`input[data-dev-kernel="${id}"]`)?.value || 0);
        if (node && doc?.set) {
            doc.set(node, 'refineEdge', { view, radius: g('re_radius'), smart: !!document.getElementById('re-smart')?.checked, smooth: g('re_smooth'), feather: g('re_feather'), contrast: g('re_contrast'), shift: g('re_shift'), clean: g('re_clean') });
            refresh?.();
        }
        closeModal?.();
        toast?.('Edge refinement saved to layer.');
    });
}

export function openLayerStylesModal({ modal, closeModal, node, doc, refresh, toast }) {
    const styles = ['Bevel & Emboss', 'Stroke', 'Inner Shadow', 'Inner Glow', 'Satin', 'Color Overlay', 'Outer Glow', 'Drop Shadow'];
    const saved = node?.layerStyles || { enabled: ['Drop Shadow'], opacity: 35, angle: 120, distance: 6, size: 14 };
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Layer styles</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-ls-grid">`
        + `<div class="bd-ls-list">${styles.map(s => `<label class="bd-ls-item"><input type="checkbox" data-ls-name="${esc(s)}"${saved.enabled?.includes(s) ? ' checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>`
        + `<div class="bd-ls-opts">`
        + bdSliderRow({ id: 'ls_opacity', label: 'Opacity', min: 0, max: 100, step: 1, val: saved.opacity, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'ls_angle', label: 'Angle', min: 0, max: 360, step: 1, val: saved.angle, bipolar: false, suffix: '°' })
        + bdSliderRow({ id: 'ls_dist', label: 'Distance', min: 0, max: 100, step: 1, val: saved.distance, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'ls_size', label: 'Size', min: 0, max: 100, step: 1, val: saved.size, bipolar: false, suffix: 'px' })
        + `</div></div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ls-apply">Apply styles</button></div>`);
    const root = document.getElementById('modal');
    wireSliders(root);
    document.getElementById('ls-apply')?.addEventListener('click', () => {
        const enabled = [...(root?.querySelectorAll('[data-ls-name]:checked') || [])].map(el => el.dataset.lsName);
        const opacity = Number(root?.querySelector('input[data-dev-kernel="ls_opacity"]')?.value || 35);
        const angle = Number(root?.querySelector('input[data-dev-kernel="ls_angle"]')?.value || 120);
        const distance = Number(root?.querySelector('input[data-dev-kernel="ls_dist"]')?.value || 6);
        const size = Number(root?.querySelector('input[data-dev-kernel="ls_size"]')?.value || 14);
        if (node && doc?.set) {
            doc.set(node, 'layerStyles', { enabled, opacity, angle, distance, size });
            const rad = (angle * Math.PI) / 180;
            const fx = [];
            if (enabled.includes('Drop Shadow')) fx.push({ type: 'drop', x: Math.round(Math.cos(rad) * distance), y: Math.round(Math.sin(rad) * distance), blur: size, spread: 0, color: '#000000', opacity: opacity / 100, visible: true });
            if (enabled.includes('Inner Shadow')) fx.push({ type: 'inner', x: Math.round(Math.cos(rad) * distance), y: Math.round(Math.sin(rad) * distance), blur: size, spread: 0, color: '#000000', opacity: opacity / 100, visible: true });
            if (fx.length) doc.set(node, 'effects', fx);
            refresh?.();
        }
        closeModal?.();
        toast?.(`Applied ${enabled.length} layer style(s).`);
    });
}

export function openBrushStudioModal({ modal, closeModal, values = {}, onSave, toast }) {
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Brush studio</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-4" style="margin:0 0 10px">`
        + ['Tip', 'Dynamics', 'Scatter', 'Transfer'].map((t, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-bs-tab="${t.toLowerCase()}">${t}</button>`).join('')
        + `</div>`
        + `<div class="bd-bs-preview"><svg viewBox="0 0 320 48" width="100%" height="48"><path id="bs-path" d="M16 32 C80 4, 160 44, 240 16 S290 28, 304 20" fill="none" stroke="currentColor" stroke-width="${Math.max(2, Math.min(20, (values.size ?? 30) / 3))}" stroke-linecap="round"/></svg></div>`
        + bdSliderRow({ id: 'bs_size', label: 'Size', min: 1, max: 200, step: 1, val: values.size ?? 30, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'bs_hard', label: 'Hardness', min: 0, max: 100, step: 1, val: values.hardness ?? 85, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'bs_space', label: 'Spacing', min: 1, max: 200, step: 1, val: values.spacing ?? 12, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'bs_jitter', label: 'Jitter', min: 0, max: 100, step: 1, val: values.jitter ?? 0, bipolar: false, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="bs-save">Save brush</button></div>`);
    const root = document.getElementById('modal');
    wireSliders(root);
    root?.querySelector('input[data-dev-kernel="bs_size"]')?.addEventListener('input', e => {
        const p = document.getElementById('bs-path');
        if (p) p.setAttribute('stroke-width', String(Math.max(2, Math.min(22, Number(e.target.value) / 3))));
    });
    root?.querySelectorAll('[data-bs-tab]').forEach(btn => btn.addEventListener('click', () => {
        root.querySelectorAll('[data-bs-tab]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('bs-save')?.addEventListener('click', () => {
        const g = id => Number(root?.querySelector(`input[data-dev-kernel="${id}"]`)?.value || 0);
        onSave?.({ size: g('bs_size'), hardness: g('bs_hard'), spacing: g('bs_space'), jitter: g('bs_jitter') });
        closeModal?.();
        toast?.('Brush settings applied.');
    });
}

export function openStrokeSelectionModal({ modal, closeModal, node, doc, refresh, toast }) {
    let align = node?.strokeAlign || 'inside';
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Stroke selection</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + bdSliderRow({ id: 'ss_w', label: 'Width', min: 1, max: 64, step: 1, val: node?.strokeWidth || 2, bipolar: false, suffix: 'px' })
        + `<div class="bd-dev-seg bd-dev-seg-3" style="margin:8px 0">`
        + ['inside', 'center', 'outside'].map(a => `<button type="button" class="${a === align ? 'active' : ''}" data-ss-align="${a}">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')
        + `</div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ss-apply">Stroke</button></div>`);
    const root = document.getElementById('modal');
    wireSliders(root);
    root?.querySelectorAll('[data-ss-align]').forEach(btn => btn.addEventListener('click', () => {
        align = btn.dataset.ssAlign;
        root.querySelectorAll('[data-ss-align]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('ss-apply')?.addEventListener('click', () => {
        const w = Number(root?.querySelector('input[data-dev-kernel="ss_w"]')?.value || 2);
        if (node && doc?.set) {
            if (!node.stroke || node.stroke === 'none') doc.set(node, 'stroke', '#1677ff');
            doc.set(node, 'strokeWidth', w);
            doc.set(node, 'strokeAlign', align);
            refresh?.();
        }
        closeModal?.();
        toast?.(`Stroke applied (${w}px, ${align}).`);
    });
}
