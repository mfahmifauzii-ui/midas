import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// ColorPicker (antd ColorPicker): a bordered trigger holding the colour block and, with Show text, the colour written in the chosen Format (hex, rgb or hsb). Value is user
// content (a colour text), not a variable, as an Image's picture: it writes the block's fill and the text; empty or unknown is antd's cleared colour (no fill, "Transparent").
// Size is the five Midas steps (antd small, middle, large at sm, md, lg). The popup panel is not built (docs/color-picker.md).

/** @type {TemplateSchema} */
export const COLOR_PICKER = {
    id: 'antd-color-picker',
    name: 'Color Picker',
    primarySlot: 'triggerText',
    element: { tag: 'div', attrs: { role: 'button', tabindex: '0' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'swatch', kind: 'frame', parent: 'trigger', layout: 'none' },
        { id: 'triggerText', name: 'Color text', kind: 'text', parent: 'trigger', optional: true, managed: true, typography: 'text', text: { color: { value: 'value', format: 'format' } }, shownWhen: { prop: 'showText', is: true } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        value: { source: 'literal', type: 'string', default: '#1677ff', node: { key: 'swatch', field: 'fillColor' } },
        format: { source: 'literal', type: 'enum', options: ['hex', 'rgb', 'hsb'], labels: { hex: 'HEX', rgb: 'RGB', hsb: 'HSB' }, default: 'hex' },
        showText: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: ['height', 'padding', 'radius', 'gap', 'borderWidth', 'swatchSize', 'swatchRadius', 'textTypography', 'bg', 'border', 'border-hover', 'swatch-border', 'fg', 'fg-disabled', 'bg-disabled'] },
    tokenKinds: {
        height: 'length', padding: 'length', radius: 'length', gap: 'length', borderWidth: 'length', swatchSize: 'length', swatchRadius: 'length', textTypography: 'typography',
        bg: 'color', border: 'color', 'border-hover': 'color', 'swatch-border': 'color', fg: 'color', 'fg-disabled': 'color', 'bg-disabled': 'color',
    },
    tokenRoles: {
        height: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        padding: spaceLadder([4, 4, 4, 4, 4]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        gap: spaceLadder([4, 6, 8, 8, 10]),
        borderWidth: 'border-width',
        // antd's colour block: controlHeightXS in a small trigger, controlHeightSM in the middle one, controlHeight in a large one.
        swatchSize: roleLadder(['height-xs', 'height-xs', 'height-sm', 'height', 'height-lg']),
        swatchRadius: roleLadder(['radius-xs', 'radius-xs', 'radius-sm', 'radius', 'radius-lg']),
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'bg-elevated',
        border: 'border',
        'border-hover': 'brand-hover',
        'swatch-border': 'fill-secondary',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        'bg-disabled': 'bg-disabled',
    },
    persistentStates: { disabled: { prop: 'disabled', tokens: { bg: 'bg-disabled', fg: 'fg-disabled' } } },
    previewStates: { hover: { border: 'border-hover' } },
    statePseudo: { disabled: ':disabled', hover: ':hover' },
    motion: { transitions: [{ key: 'trigger', props: ['border-color'], duration: '0.2s', timing: 'ease' }] },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        trigger: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', minHeight: 'height', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        swatch: { stroke: 'swatch-border', strokeWidth: 'borderWidth', radius: 'swatchRadius', size: 'swatchSize' },
        triggerText: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
