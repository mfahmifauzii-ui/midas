// Dynamic contextual HUD definitions for Photo mode's floating top bar.
// Pure data + HTML builder so unit tests can cover every tool without a DOM.

const DEFAULT_ITEMS = [
    { kind: 'btn', action: 'remove-bg', label: 'Remove BG' },
    { kind: 'btn', action: 'select-subject', label: 'Select subject' },
    { kind: 'sep' },
    { kind: 'btn', action: 'looks', label: 'Looks' },
    { kind: 'btn', action: 'crop', label: 'Crop' },
    { kind: 'btn', action: 'transform', label: 'Transform' },
];

const HUD_BY_TOOL = {
    crop: [
        { kind: 'label', text: 'Crop' },
        { kind: 'btn', action: 'crop-ratio:free', label: 'Free' },
        { kind: 'btn', action: 'crop-ratio:1:1', label: '1:1' },
        { kind: 'btn', action: 'crop-ratio:4:3', label: '4:3' },
        { kind: 'btn', action: 'crop-ratio:16:9', label: '16:9' },
        { kind: 'sep' },
        { kind: 'btn', action: 'crop-apply', label: 'Apply' },
        { kind: 'btn', action: 'crop-cancel', label: 'Done' },
    ],
    rect: [
        { kind: 'label', text: 'Crop' },
        { kind: 'btn', action: 'crop-ratio:free', label: 'Free' },
        { kind: 'btn', action: 'crop-ratio:1:1', label: '1:1' },
        { kind: 'btn', action: 'crop-ratio:4:3', label: '4:3' },
        { kind: 'btn', action: 'crop-ratio:16:9', label: '16:9' },
        { kind: 'sep' },
        { kind: 'btn', action: 'crop-apply', label: 'Apply' },
        { kind: 'btn', action: 'crop-cancel', label: 'Done' },
    ],
    liquify: [
        { kind: 'label', text: 'Liquify' },
        { kind: 'range', param: 'size', label: 'Size', min: 10, max: 200, step: 1, defaultValue: 64 },
        { kind: 'range', param: 'strength', label: 'Strength', min: 1, max: 100, step: 1, defaultValue: 50 },
        { kind: 'sep' },
        { kind: 'btn', action: 'liquify-reset', label: 'Reset' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    marqueeRect: [
        { kind: 'label', text: 'Selection' },
        { kind: 'btn', action: 'select-subject', label: 'Select subject' },
        { kind: 'btn', action: 'sel-invert', label: 'Invert' },
        { kind: 'btn', action: 'sel-feather', label: 'Feather' },
        { kind: 'sep' },
        { kind: 'btn', action: 'sel-clear', label: 'Deselect' },
    ],
    lasso: [
        { kind: 'label', text: 'Lasso' },
        { kind: 'btn', action: 'select-subject', label: 'Select subject' },
        { kind: 'btn', action: 'sel-invert', label: 'Invert' },
        { kind: 'btn', action: 'sel-feather', label: 'Feather' },
        { kind: 'sep' },
        { kind: 'btn', action: 'sel-clear', label: 'Deselect' },
    ],
    subjectSelect: [
        { kind: 'label', text: 'Subject' },
        { kind: 'btn', action: 'remove-bg', label: 'Remove BG' },
        { kind: 'btn', action: 'sel-invert', label: 'Invert' },
        { kind: 'btn', action: 'sel-feather', label: 'Feather' },
        { kind: 'sep' },
        { kind: 'btn', action: 'sel-clear', label: 'Deselect' },
    ],
    brush: [
        { kind: 'label', text: 'Brush' },
        { kind: 'range', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 24 },
        { kind: 'range', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100 },
        { kind: 'range', param: 'hardness', label: 'Hardness', min: 0, max: 100, step: 1, defaultValue: 80 },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    eraser: [
        { kind: 'label', text: 'Eraser' },
        { kind: 'range', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 32 },
        { kind: 'range', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100 },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    dodge: [
        { kind: 'label', text: 'Dodge / Burn' },
        { kind: 'range', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 40 },
        { kind: 'range', param: 'opacity', label: 'Exposure', min: 1, max: 100, step: 1, defaultValue: 35 },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    cloneStamp: [
        { kind: 'label', text: 'Clone' },
        { kind: 'range', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 32 },
        { kind: 'range', param: 'opacity', label: 'Opacity', min: 1, max: 100, step: 1, defaultValue: 100 },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    healing: [
        { kind: 'label', text: 'Healing' },
        { kind: 'range', param: 'size', label: 'Size', min: 1, max: 200, step: 1, defaultValue: 28 },
        { kind: 'range', param: 'hardness', label: 'Softness', min: 0, max: 100, step: 1, defaultValue: 60 },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
    gradient: [
        { kind: 'label', text: 'Gradient' },
        { kind: 'btn', action: 'grad-type:linear', label: 'Linear' },
        { kind: 'btn', action: 'grad-type:radial', label: 'Radial' },
        { kind: 'btn', action: 'grad-reverse', label: 'Reverse' },
        { kind: 'sep' },
        { kind: 'btn', action: 'tool-done', label: 'Done' },
    ],
};

/**
 * Returns the contextual HUD items for a given tool id in Photo mode.
 * @param {string} tool
 */
export function photoHudForTool(tool) {
    return HUD_BY_TOOL[tool] || DEFAULT_ITEMS;
}

const escAttr = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Renders the inner HTML for `#photo-top-bar` for the active Photo tool.
 * @param {string} tool
 * @param {Record<string, number>} [values]
 */
export function renderPhotoHudHtml(tool, values = {}) {
    return photoHudForTool(tool).map(item => {
        if (item.kind === 'sep') return '<span class="ptb-sep"></span>';
        if (item.kind === 'label') return `<span class="ptb-label">${escAttr(item.text)}</span>`;
        if (item.kind === 'range') {
            const val = Number.isFinite(Number(values[item.param])) ? Number(values[item.param]) : item.defaultValue;
            return `<label class="ptb-range"><span>${escAttr(item.label)}</span><input type="range" min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" data-ptb-param="${escAttr(item.param)}" aria-label="${escAttr(item.label)}" /></label>`;
        }
        return `<button type="button" class="ptb-btn" data-ptb-action="${escAttr(item.action)}">${escAttr(item.label)}</button>`;
    }).join('');
}
