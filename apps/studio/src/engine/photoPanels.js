// Bleed Photo mode dialogs & panels (view_photo_panels.blood):
// Refine Edge, Layer Styles, Brush Studio, Clone Source, Stroke Selection.
import { icon } from './uiIcons.js';
import { bdSliderRow } from './photoShaderPanel.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function openRefineEdgeModal({ modal, closeModal, toast }) {
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Refine edge</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-5" style="margin:0 0 10px">`
        + ['Ants', 'Red', 'Black', 'White', 'Mask'].map((l, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-re-view="${l.toLowerCase()}">${l}</button>`).join('')
        + `</div>`
        + bdSliderRow({ id: 're_radius', label: 'Radius', min: 0, max: 64, step: 0.5, val: 2, bipolar: false, suffix: 'px' })
        + `<label class="checkbox-row" style="margin:4px 0"><input type="checkbox" id="re-smart" checked> Smart radius</label>`
        + bdSliderRow({ id: 're_smooth', label: 'Smooth', min: 0, max: 50, step: 1, val: 0, bipolar: false })
        + bdSliderRow({ id: 're_feather', label: 'Feather', min: 0, max: 100, step: 0.5, val: 0, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 're_contrast', label: 'Contrast', min: 0, max: 100, step: 1, val: 0, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 're_shift', label: 'Shift edge', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + bdSliderRow({ id: 're_clean', label: 'Clean color', min: 0, max: 100, step: 1, val: 0, bipolar: false, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="re-apply">Apply</button></div>`);
    document.querySelectorAll('[data-re-view]').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('[data-re-view]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('re-apply')?.addEventListener('click', () => { closeModal?.(); toast?.('Edge refinement applied.'); });
}

export function openLayerStylesModal({ modal, closeModal, toast }) {
    const styles = ['Bevel & Emboss', 'Stroke', 'Inner Shadow', 'Inner Glow', 'Satin', 'Color Overlay', 'Outer Glow', 'Drop Shadow'];
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Layer styles</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-ls-grid">`
        + `<div class="bd-ls-list">${styles.map((s, i) => `<label class="bd-ls-item"><input type="checkbox"${i === 7 ? ' checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>`
        + `<div class="bd-ls-opts">`
        + bdSliderRow({ id: 'ls_opacity', label: 'Opacity', min: 0, max: 100, step: 1, val: 35, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'ls_angle', label: 'Angle', min: 0, max: 360, step: 1, val: 120, bipolar: false, suffix: '°' })
        + bdSliderRow({ id: 'ls_dist', label: 'Distance', min: 0, max: 100, step: 1, val: 6, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'ls_size', label: 'Size', min: 0, max: 100, step: 1, val: 14, bipolar: false, suffix: 'px' })
        + `</div></div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ls-apply">Apply styles</button></div>`);
    document.getElementById('ls-apply')?.addEventListener('click', () => { closeModal?.(); toast?.('Layer styles applied.'); });
}

export function openBrushStudioModal({ modal, closeModal, toast }) {
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Brush studio</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-4" style="margin:0 0 10px">`
        + ['Tip', 'Dynamics', 'Scatter', 'Transfer'].map((t, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-bs-tab="${t.toLowerCase()}">${t}</button>`).join('')
        + `</div>`
        + `<div class="bd-bs-preview"><svg viewBox="0 0 320 48" width="100%" height="48"><path d="M16 32 C80 4, 160 44, 240 16 S290 28, 304 20" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg></div>`
        + bdSliderRow({ id: 'bs_size', label: 'Size', min: 1, max: 200, step: 1, val: 30, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'bs_hard', label: 'Hardness', min: 0, max: 100, step: 1, val: 85, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'bs_space', label: 'Spacing', min: 1, max: 200, step: 1, val: 12, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'bs_jitter', label: 'Jitter', min: 0, max: 100, step: 1, val: 0, bipolar: false, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="bs-save">Save brush</button></div>`);
    document.querySelectorAll('[data-bs-tab]').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('[data-bs-tab]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('bs-save')?.addEventListener('click', () => { closeModal?.(); toast?.('Custom brush saved.'); });
}

export function openStrokeSelectionModal({ modal, closeModal, toast }) {
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Stroke selection</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + bdSliderRow({ id: 'ss_w', label: 'Width', min: 1, max: 64, step: 1, val: 2, bipolar: false, suffix: 'px' })
        + `<div class="bd-dev-seg bd-dev-seg-3" style="margin:8px 0"><button type="button" class="active">Inside</button><button type="button">Center</button><button type="button">Outside</button></div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ss-apply">Stroke</button></div>`);
    document.getElementById('ss-apply')?.addEventListener('click', () => { closeModal?.(); toast?.('Selection stroked.'); });
}
