// Dynamic contextual HUD definitions for ALL 13 Bleed contextual HUD bars (view_shell.blood).
// Uses compact scrubbable numeric pill fields, brush tip preview disc, toggle chips, selects, and Lucide icons.
import { icon } from './uiIcons.js';

const SYMMETRY_OPTIONS = [
    ['off', 'Off'],
    ['vertical', 'Vertical'],
    ['horizontal', 'Horizontal'],
    ['both', 'Both'],
    ['radial-4', 'Radial 4'],
    ['radial-6', 'Radial 6'],
    ['radial-8', 'Radial 8'],
    ['radial-12', 'Radial 12'],
];

const BRUSH_PROFILES = [
    ['uniform', 'Uniform'],
    ['taper', 'Taper Ends'],
    ['calligraphic', 'Calligraphic'],
];

const DEFAULT_ITEMS = [
    { kind: 'btn', action: 'remove-bg', label: 'Remove BG' },
    { kind: 'btn', action: 'select-subject', label: 'Select subject' },
    { kind: 'sep' },
    { kind: 'btn', action: 'looks', label: 'Looks' },
    { kind: 'btn', action: 'crop', label: 'Crop' },
    { kind: 'btn', action: 'transform', label: 'Transform' },
];

const SELECT_HUD = [
    { kind: 'btn', action: 'sel-refine', label: 'Refine edge', icon: 'wand' },
    { kind: 'btn', action: 'sel-mask', label: 'Mask', icon: 'mask' },
    { kind: 'btn', action: 'sel-fill', label: 'Fill', icon: 'fillSwatch' },
    { kind: 'btn', action: 'sel-stroke', label: 'Stroke…', icon: 'squareDashed' },
    { kind: 'btn', action: 'sel-inpaint', label: 'Smart fill', icon: 'sparkles' },
    { kind: 'sep' },
    { kind: 'btn', action: 'sel-invert', label: 'Invert', icon: 'arrowLeftRight' },
    { kind: 'btn', action: 'sel-feather', label: 'Feather', icon: 'droplet' },
    { kind: 'btn', action: 'sel-save', label: 'Save', icon: 'pin' },
    { kind: 'btn', action: 'sel-clear', label: 'Deselect', icon: 'close' },
];

const CROP_HUD = [
    { kind: 'chip', action: 'crop-ratio:free', param: 'cropRatio', match: 'free', label: 'Free' },
    { kind: 'chip', action: 'crop-ratio:original', param: 'cropRatio', match: 'original', label: 'Original' },
    { kind: 'chip', action: 'crop-ratio:1:1', param: 'cropRatio', match: '1:1', label: '1:1' },
    { kind: 'chip', action: 'crop-ratio:4:3', param: 'cropRatio', match: '4:3', label: '4:3' },
    { kind: 'chip', action: 'crop-ratio:16:9', param: 'cropRatio', match: '16:9', label: '16:9' },
    { kind: 'chip', action: 'crop-ratio:9:16', param: 'cropRatio', match: '9:16', label: '9:16' },
    { kind: 'sep' },
    { kind: 'num', param: 'cropW', label: 'W', min: 1, max: 16384, step: 1, defaultValue: 0, unit: 'px' },
    { kind: 'num', param: 'cropH', label: 'H', min: 1, max: 16384, step: 1, defaultValue: 0, unit: 'px' },
    { kind: 'btn', action: 'crop-reset', label: 'Reset' },
    { kind: 'btn', action: 'crop-apply', label: 'Apply' },
    { kind: 'btn', action: 'crop-cancel', label: 'Done' },
];

const HUD_BY_TOOL = {
    crop: CROP_HUD,
    rect: CROP_HUD,
    marqueeRect: SELECT_HUD,
    lasso: SELECT_HUD,
    subjectSelect: SELECT_HUD,
    liquify: [
        { kind: 'chip', action: 'liquify-mode:push', param: 'liquifyMode', match: 'push', label: 'Push' },
        { kind: 'chip', action: 'liquify-mode:bloat', param: 'liquifyMode', match: 'bloat', label: 'Bloat' },
        { kind: 'chip', action: 'liquify-mode:pinch', param: 'liquifyMode', match: 'pinch', label: 'Pinch' },
        { kind: 'chip', action: 'liquify-mode:twirl', param: 'liquifyMode', match: 'twirl', label: 'Twirl' },
        { kind: 'chip', action: 'liquify-mode:restore', param: 'liquifyMode', match: 'restore', label: 'Restore' },
        { kind: 'sep' },
        { kind: 'num', param: 'size', label: 'Size', min: 10, max: 200, step: 1, defaultValue: 64, unit: 'px' },
        { kind: 'num', param: 'strength', label: 'Strength', min: 1, max: 100, step: 1, defaultValue: 50, unit: '%' },
        { kind: 'num', param: 'density', label: 'Density', min: 1, max: 100, step: 1, defaultValue: 50, unit: '%' },
        { kind: 'btn', action: 'liquify-reset', label: 'Reset' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    brush: [
        { kind: 'tip', action: 'brush-tips' },
        { kind: 'num', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 30, unit: 'px' },
        { kind: 'num', param: 'hardness', label: 'Hardness', min: 0, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'flow', label: 'Flow', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'smoothing', label: 'Smoothing', min: 0, max: 100, step: 1, defaultValue: 10, unit: '%' },
        { kind: 'chip', action: 'brush-pressure', param: 'pressure', label: 'Pressure' },
        { kind: 'select', param: 'symmetry', label: 'Symmetry', options: SYMMETRY_OPTIONS, defaultValue: 'off' },
    ],
    eraser: [
        { kind: 'tip', action: 'brush-tips' },
        { kind: 'num', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 32, unit: 'px' },
        { kind: 'num', param: 'hardness', label: 'Hardness', min: 0, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'flow', label: 'Flow', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'chip', action: 'brush-pressure', param: 'pressure', label: 'Pressure' },
        { kind: 'select', param: 'symmetry', label: 'Symmetry', options: SYMMETRY_OPTIONS, defaultValue: 'off' },
    ],
    dodge: [
        { kind: 'tip', action: 'brush-tips' },
        { kind: 'num', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 40, unit: 'px' },
        { kind: 'num', param: 'hardness', label: 'Hardness', min: 0, max: 100, step: 1, defaultValue: 50, unit: '%' },
        { kind: 'num', param: 'opacity', label: 'Exposure', min: 1, max: 100, step: 1, defaultValue: 35, unit: '%' },
        { kind: 'num', param: 'flow', label: 'Flow', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'sep' },
        { kind: 'chip', action: 'dodge-tone:shadows', param: 'dodgeTone', match: 'shadows', label: 'Shadows' },
        { kind: 'chip', action: 'dodge-tone:midtones', param: 'dodgeTone', match: 'midtones', label: 'Midtones' },
        { kind: 'chip', action: 'dodge-tone:highlights', param: 'dodgeTone', match: 'highlights', label: 'Highlights' },
        { kind: 'chip', action: 'brush-pressure', param: 'pressure', label: 'Pressure' },
    ],
    cloneStamp: [
        { kind: 'tip', action: 'brush-tips' },
        { kind: 'num', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 32, unit: 'px' },
        { kind: 'num', param: 'hardness', label: 'Hardness', min: 0, max: 100, step: 1, defaultValue: 80, unit: '%' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'num', param: 'flow', label: 'Flow', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'chip', action: 'clone-aligned', param: 'cloneAligned', label: 'Aligned' },
        { kind: 'chip', action: 'brush-pressure', param: 'pressure', label: 'Pressure' },
    ],
    healing: [
        { kind: 'tip', action: 'brush-tips' },
        { kind: 'num', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 28, unit: 'px' },
        { kind: 'num', param: 'hardness', label: 'Softness', min: 0, max: 100, step: 1, defaultValue: 60, unit: '%' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'chip', action: 'clone-aligned', param: 'cloneAligned', label: 'Aligned' },
        { kind: 'chip', action: 'brush-pressure', param: 'pressure', label: 'Pressure' },
    ],
    bucket: [
        { kind: 'num', param: 'tolerance', label: 'Tolerance', min: 0, max: 255, step: 1, defaultValue: 32, unit: '' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'chip', action: 'contiguous', param: 'contiguous', label: 'Contiguous' },
        { kind: 'chip', action: 'sample-all', param: 'sampleAll', label: 'All layers' },
    ],
    gradient: [
        { kind: 'chip', action: 'grad-type:linear', param: 'gradType', match: 'linear', label: 'Linear' },
        { kind: 'chip', action: 'grad-type:radial', param: 'gradType', match: 'radial', label: 'Radial' },
        { kind: 'chip', action: 'grad-type:angle', param: 'gradType', match: 'angle', label: 'Angle' },
        { kind: 'chip', action: 'grad-type:reflected', param: 'gradType', match: 'reflected', label: 'Reflected' },
        { kind: 'chip', action: 'grad-type:diamond', param: 'gradType', match: 'diamond', label: 'Diamond' },
        { kind: 'sep' },
        { kind: 'num', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100, unit: '%' },
        { kind: 'chip', action: 'grad-reverse', param: 'gradReverse', label: 'Reverse' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    transform: [
        { kind: 'btn', action: 'transform:flip-h', label: 'Flip H', icon: 'flipH' },
        { kind: 'btn', action: 'transform:flip-v', label: 'Flip V', icon: 'flipV' },
        { kind: 'btn', action: 'transform:rot90', label: '90°', icon: 'rotate' },
        { kind: 'sep' },
        { kind: 'chip', action: 'transform:free', param: 'transformMode', match: 'free', label: 'Free' },
        { kind: 'chip', action: 'transform:distort', param: 'transformMode', match: 'distort', label: 'Distort' },
        { kind: 'chip', action: 'transform:perspective', param: 'transformMode', match: 'perspective', label: 'Perspective' },
        { kind: 'chip', action: 'transform:warp', param: 'transformMode', match: 'warp', label: 'Warp' },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Cancel' },
        { kind: 'btn', action: 'crop-apply', label: 'Apply' },
    ],
    vectorEdit: [
        { kind: 'btn', action: 'vec:move', label: 'Move', icon: 'cursor' },
        { kind: 'btn', action: 'vec:direct', label: 'Direct', icon: 'move' },
        { kind: 'btn', action: 'vec:pen', label: 'Pen', icon: 'pen' },
        { kind: 'btn', action: 'vec:bend', label: 'Bend', icon: 'spline' },
        { kind: 'btn', action: 'vec:knife', label: 'Cut', icon: 'scissors' },
        { kind: 'btn', action: 'vec:join', label: 'Join', icon: 'link' },
        { kind: 'btn', action: 'vec:close', label: 'Close path', icon: 'check' },
        { kind: 'btn', action: 'vec:reverse', label: 'Reverse', icon: 'arrowLeftRight' },
        { kind: 'btn', action: 'vec:offset', label: 'Offset', icon: 'maximize2' },
        { kind: 'btn', action: 'vec:fillrule', label: 'Fill rule', icon: 'layers' },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done', icon: 'trash' },
    ],
    boolean: [
        { kind: 'btn', action: 'boolean:union', label: 'Union', icon: 'boolUnion' },
        { kind: 'btn', action: 'boolean:subtract', label: 'Subtract', icon: 'boolSubtract' },
        { kind: 'btn', action: 'boolean:intersect', label: 'Intersect', icon: 'boolIntersect' },
        { kind: 'btn', action: 'boolean:exclude', label: 'Exclude', icon: 'boolExclude' },
        { kind: 'sep' },
        { kind: 'btn', action: 'boolean:flatten', label: 'Flatten', icon: 'flatten' },
    ],
    scale: [
        { kind: 'label', text: 'Scale' },
        { kind: 'btn', action: 'scale:1x', label: '1×' },
        { kind: 'btn', action: 'scale:2x', label: '2×' },
        { kind: 'sep' },
        { kind: 'num', param: 'cropW', label: 'W', min: 1, max: 16384, step: 1, defaultValue: 0, unit: 'px' },
        { kind: 'num', param: 'cropH', label: 'H', min: 1, max: 16384, step: 1, defaultValue: 0, unit: 'px' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    drawBrush: [
        { kind: 'num', param: 'brushWidth', label: 'Width', min: 1, max: 100, step: 1, defaultValue: 4, unit: 'px' },
        { kind: 'num', param: 'smoothing', label: 'Smoothing', min: 0, max: 100, step: 1, defaultValue: 10, unit: '%' },
        { kind: 'num', param: 'taper', label: 'Taper', min: 0, max: 100, step: 1, defaultValue: 0, unit: '%' },
        { kind: 'select', param: 'profile', label: 'Profile', options: BRUSH_PROFILES, defaultValue: 'uniform' },
    ],
};

/**
 * Returns the contextual HUD items for a given tool id.
 * @param {string} tool
 */
export function photoHudForTool(tool) {
    return HUD_BY_TOOL[tool] || DEFAULT_ITEMS;
}

const escAttr = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Renders the inner HTML for `#photo-top-bar` for the active HUD key (exact Bleed HUD primitives).
 * @param {string} tool
 * @param {Record<string, any>} [values]
 */
export function renderPhotoHudHtml(tool, values = {}) {
    return photoHudForTool(tool).map(item => {
        if (item.kind === 'sep') return '<span class="ptb-sep"></span>';
        if (item.kind === 'label') return `<span class="ptb-label">${escAttr(item.text)}</span>`;
        if (item.kind === 'tip') {
            return `<button type="button" class="bd-hud-tip" data-ptb-action="${escAttr(item.action)}" title="Brush tips" aria-label="Brush tips"><span class="bd-hud-disc"></span></button>`;
        }
        if (item.kind === 'num') {
            const val = Number.isFinite(Number(values[item.param])) ? Number(values[item.param]) : item.defaultValue;
            return `<label class="bd-hud-num"><span class="bd-hud-lbl">${escAttr(item.label)}</span>`
                + `<span class="bd-hud-pill"><input type="number" class="bd-hud-input" min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" data-ptb-param="${escAttr(item.param)}" aria-label="${escAttr(item.label)}" />`
                + (item.unit ? `<span class="bd-hud-unit">${escAttr(item.unit)}</span>` : '')
                + `</span></label>`;
        }
        if (item.kind === 'chip') {
            const on = item.match !== undefined ? values[item.param] === item.match : !!values[item.param];
            return `<button type="button" class="bd-hud-chip${on ? ' active' : ''}" data-ptb-action="${escAttr(item.action)}" aria-pressed="${on}">${escAttr(item.label)}</button>`;
        }
        if (item.kind === 'select') {
            const cur = values[item.param] ?? item.defaultValue;
            const opts = item.options.map(([v, l]) => `<option value="${escAttr(v)}"${v === cur ? ' selected' : ''}>${escAttr(l)}</option>`).join('');
            return `<label class="bd-hud-num"><span class="bd-hud-lbl">${escAttr(item.label)}</span>`
                + `<select class="bd-hud-select" data-ptb-param="${escAttr(item.param)}" aria-label="${escAttr(item.label)}">${opts}</select></label>`;
        }
        const ico = item.icon ? `${icon(item.icon, 14)} ` : '';
        return `<button type="button" class="ptb-btn" data-ptb-action="${escAttr(item.action)}">${ico}${escAttr(item.label)}</button>`;
    }).join('');
}
