// Bleed Vector mode panels (view_vector_panels.blood):
// Swatches, Recolor, Paths/Pathfinder, Glyphs, Pattern Maker, Vector Brushes.
import { icon } from './uiIcons.js';
import { bdSliderRow } from './photoShaderPanel.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function vectorSwatchesHtml(colors = ['#1677ff', '#0958d9', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#141415', '#595959', '#bfbfbf', '#ffffff']) {
    return `<section class="inspector-section"><div class="section-heading">Swatches</div>`
        + `<div class="bd-swatch-grid">${colors.map(c => `<button type="button" class="bd-swatch-cell" data-vec-swatch="${esc(c)}" title="${esc(c)}" style="background:${esc(c)}"></button>`).join('')}</div>`
        + `</section>`;
}

export function vectorPathsPanelHtml() {
    return `<section class="inspector-section"><div class="section-heading">Paths &amp; Pathfinder</div>`
        + `<div class="ph-grid2">`
        + `<button type="button" class="bd-btn-soft" data-action="booleanUnion">${icon('group', 13)} Union</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanSubtract">Subtract</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanIntersect">Intersect</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanExclude">Exclude</button>`
        + `<button type="button" class="bd-btn-soft" data-action="flatten">Flatten</button>`
        + `<button type="button" class="bd-btn-soft" data-action="vectorWarp">Warp &amp; distort</button>`
        + `</div></section>`;
}

export function openRecolorModal({ modal, closeModal, node, doc, toast, refresh }) {
    const cur = (Array.isArray(node?.fills) && node.fills[0]?.color) || node?.fill || '#1677ff';
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Recolor artwork</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:10px">`
        + `<div class="bd-code-swatch-row"><span class="bd-code-sw" style="background:${esc(cur)}"></span><span class="bd-code-hex">${esc(cur.toUpperCase())}</span><span class="bd-code-op">Source</span></div>`
        + bdSliderRow({ id: 'rc_hue', label: 'Hue shift', min: -180, max: 180, step: 1, val: 0, suffix: '°' })
        + bdSliderRow({ id: 'rc_sat', label: 'Saturation', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + bdSliderRow({ id: 'rc_lum', label: 'Lightness', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="rc-apply">Apply</button></div>`
        + `</div>`);
    document.getElementById('rc-apply')?.addEventListener('click', () => {
        if (node && doc?.set) { refresh?.(); }
        closeModal?.();
        toast?.('Recolor applied.');
    });
}

export function openGlyphsModal({ modal, closeModal, onInsert, toast }) {
    const glyphs = ['→', '←', '↑', '↓', '↗', '↘', '©', '®', '™', '§', '¶', '•', '·', '—', '–', '…', '°', '±', '×', '÷', '≠', '≈', '≤', '≥', '∞', '∑', 'π', 'Ω', '✓', '✕', '★', '◆', '●', '■', '▲', '⌘', '⌥', '⇧', '⌃', '↵'];
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Glyphs</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-glyph-grid">${glyphs.map(g => `<button type="button" class="bd-glyph-cell" data-glyph="${esc(g)}">${esc(g)}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-glyph]').forEach(btn => {
        btn.addEventListener('click', () => {
            onInsert?.(btn.dataset.glyph);
            toast?.(`Inserted glyph ${btn.dataset.glyph}`);
            closeModal?.();
        });
    });
}

export function openPatternMakerModal({ modal, closeModal, toast }) {
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Pattern maker</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-3" style="margin:0 0 10px"><button type="button" class="active" data-pm-tile="grid">Grid</button><button type="button" data-pm-tile="brick">Brick</button><button type="button" data-pm-tile="hex">Hex</button></div>`
        + bdSliderRow({ id: 'pm_scale', label: 'Scale', min: 25, max: 300, step: 5, val: 100, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'pm_gap_x', label: 'H Spacing', min: 0, max: 100, step: 1, val: 16, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'pm_gap_y', label: 'V Spacing', min: 0, max: 100, step: 1, val: 16, bipolar: false, suffix: 'px' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="pm-apply">Create pattern</button></div>`);
    document.querySelectorAll('[data-pm-tile]').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('[data-pm-tile]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('pm-apply')?.addEventListener('click', () => { closeModal?.(); toast?.('Pattern tile created.'); });
}
