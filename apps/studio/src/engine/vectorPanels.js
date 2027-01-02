// Bleed Vector mode panels wired to real color/HSL remapping, glyphs, and pattern fill state.
import { icon } from './uiIcons.js';
import { bdSliderRow } from './photoShaderPanel.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function hexToHsl(hex) {
    const clean = String(hex || '#1677ff').replace('#', '');
    const r = (parseInt(clean.slice(0, 2), 16) || 0) / 255;
    const g = (parseInt(clean.slice(2, 4), 16) || 0) / 255;
    const b = (parseInt(clean.slice(4, 6), 16) || 0) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
    }
    return [h * 360, s * 100, l * 100];
}

function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const f = n => {
        const k = (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const col = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
        return Math.round(255 * col).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

export function vectorSwatchesHtml(colors = ['#1677ff', '#0958d9', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#141415', '#595959', '#bfbfbf', '#ffffff']) {
    return `<section class="inspector-section"><div class="section-heading">Swatches</div>`
        + `<div class="bd-swatch-grid">${colors.map(c => `<button type="button" class="bd-swatch-cell" data-vec-swatch="${esc(c)}" title="${esc(c)}" style="background:${esc(c)}"></button>`).join('')}</div>`
        + `</section>`;
}

export function vectorPathsPanelHtml() {
    return `<section class="inspector-section"><div class="section-heading">Paths &amp; Pathfinder</div>`
        + `<div class="ph-grid2">`
        + `<button type="button" class="bd-btn-soft" data-action="booleanUnion">${icon('boolUnion', 13)} Union</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanSubtract">${icon('boolSubtract', 13)} Subtract</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanIntersect">${icon('boolIntersect', 13)} Intersect</button>`
        + `<button type="button" class="bd-btn-soft" data-action="booleanExclude">${icon('boolExclude', 13)} Exclude</button>`
        + `<button type="button" class="bd-btn-soft" data-action="flatten">${icon('flatten', 13)} Flatten</button>`
        + `<button type="button" class="bd-btn-soft" data-action="vectorWarp">${icon('warp', 13)} Warp &amp; distort</button>`
        + `</div></section>`;
}

export function openRecolorModal({ modal, closeModal, node, doc, toast, refresh }) {
    const cur = (Array.isArray(node?.fills) && node.fills[0]?.color) || node?.fill || '#1677ff';
    const [h0, s0, l0] = hexToHsl(cur);
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Recolor artwork</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:10px">`
        + `<div class="bd-code-swatch-row"><span class="bd-code-sw" id="rc-preview" style="background:${esc(cur)}"></span><span class="bd-code-hex" id="rc-hex">${esc(cur.toUpperCase())}</span><span class="bd-code-op">Live</span></div>`
        + bdSliderRow({ id: 'rc_hue', label: 'Hue shift', min: -180, max: 180, step: 1, val: 0, suffix: '°' })
        + bdSliderRow({ id: 'rc_sat', label: 'Saturation', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + bdSliderRow({ id: 'rc_lum', label: 'Lightness', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="rc-apply">Apply</button></div>`
        + `</div>`);
    const root = document.getElementById('modal');
    let nextHex = cur;
    const recalc = () => {
        const dh = Number(root?.querySelector('input[data-dev-kernel="rc_hue"]')?.value || 0);
        const ds = Number(root?.querySelector('input[data-dev-kernel="rc_sat"]')?.value || 0);
        const dl = Number(root?.querySelector('input[data-dev-kernel="rc_lum"]')?.value || 0);
        nextHex = hslToHex(h0 + dh, s0 + ds, l0 + dl);
        const sw = document.getElementById('rc-preview');
        const hx = document.getElementById('rc-hex');
        if (sw) sw.style.background = nextHex;
        if (hx) hx.textContent = nextHex.toUpperCase();
    };
    root?.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
            const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
            if (out) out.textContent = `${Math.round(v)}${inp.dataset.devSuffix || ''}`;
            recalc();
        });
    });
    document.getElementById('rc-apply')?.addEventListener('click', () => {
        if (node && doc?.set) {
            doc.set(node, 'fill', nextHex);
            if (Array.isArray(node.fills) && node.fills.length) {
                doc.set(node, 'fills', node.fills.map((f, i) => i === 0 ? { ...f, color: nextHex } : f));
            }
            refresh?.();
        }
        closeModal?.();
        toast?.(`Recolored to ${nextHex.toUpperCase()}.`);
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

export function openPatternMakerModal({ modal, closeModal, node, doc, refresh, toast }) {
    let tile = node?.pattern?.tile || 'grid';
    modal(`<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Pattern maker</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="bd-dev-seg bd-dev-seg-3" style="margin:0 0 10px">`
        + ['grid', 'brick', 'hex'].map(t => `<button type="button" class="${t === tile ? 'active' : ''}" data-pm-tile="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')
        + `</div>`
        + bdSliderRow({ id: 'pm_scale', label: 'Scale', min: 25, max: 300, step: 5, val: node?.pattern?.scale ?? 100, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'pm_gap_x', label: 'H Spacing', min: 0, max: 100, step: 1, val: node?.pattern?.gapX ?? 16, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'pm_gap_y', label: 'V Spacing', min: 0, max: 100, step: 1, val: node?.pattern?.gapY ?? 16, bipolar: false, suffix: 'px' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="pm-apply">Create pattern</button></div>`);
    const root = document.getElementById('modal');
    root?.querySelectorAll('[data-pm-tile]').forEach(btn => btn.addEventListener('click', () => {
        tile = btn.dataset.pmTile;
        root.querySelectorAll('[data-pm-tile]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    root?.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
            const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
            if (out) out.textContent = `${Math.round(v)}${inp.dataset.devSuffix || ''}`;
        });
    });
    document.getElementById('pm-apply')?.addEventListener('click', () => {
        const g = id => Number(root?.querySelector(`input[data-dev-kernel="${id}"]`)?.value || 0);
        if (node && doc?.set) {
            doc.set(node, 'pattern', { tile, scale: g('pm_scale'), gapX: g('pm_gap_x'), gapY: g('pm_gap_y') });
            refresh?.();
        }
        closeModal?.();
        toast?.(`Pattern (${tile}) saved to layer.`);
    });
}
