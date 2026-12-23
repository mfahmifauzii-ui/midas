import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';
import { presetRole } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Space.Addon (antd): a short text in a box of a control's height, beside the controls of a Space.Compact (a unit, a protocol, a currency).
// Variant is outlined (the disabled fill with a border), filled (the fill alone), borderless or underlined (no fill, no border). Status colours
// the border of an outlined one, the fill of a filled one and the text. Size is the five Midas steps.

/** @type {TemplateSchema} */
export const SPACE_ADDON = {
    id: 'antd-space-addon',
    name: 'Space Addon',
    primarySlot: 'label',
    sampleProps: { text: 'http://' },
    element: { tag: 'span', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'text', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'filled', 'borderless', 'underlined'], defaultMode: 'outlined' },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'warning'], defaultMode: 'default' },
        text: { source: 'literal', type: 'string', default: 'http://', node: { key: 'label', field: 'text' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'paddingX', 'radius', 'labelTypography'],
        fromVariant: ['bg', 'border', 'border-disabled', 'borderWidth'],
        fromStatus: ['status-border', 'status-bg', 'fg', 'fg-disabled'],
    },
    tokenKinds: {
        height: 'length', paddingX: 'length', radius: 'length', borderWidth: 'length', labelTypography: 'typography',
        bg: 'color', border: 'color', 'border-disabled': 'color', 'status-border': 'color', 'status-bg': 'color', fg: 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        height: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'input-padding-x-md', 'input-padding-x-md', 'input-padding-x-lg']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        'status-border': { default: 'border', error: 'error', warning: 'warning' },
        'status-bg': { default: 'bg-disabled', error: presetRole('danger', 'subtle'), warning: presetRole('warning', 'subtle') },
        fg: { default: 'fg', error: 'error', warning: 'warning' },
        'fg-disabled': 'fg-disabled',
        bg: { outlined: 'bg-disabled', filled: './status-bg', borderless: 'transparent', underlined: 'transparent', default: 'bg-disabled' },
        border: { outlined: './status-border', filled: 'transparent', borderless: 'transparent', underlined: 'transparent', default: './status-border' },
        // A disabled filled addon takes the border back.
        'border-disabled': { outlined: './status-border', filled: 'border', borderless: 'transparent', underlined: 'transparent', default: './status-border' },
        borderWidth: { outlined: 'border-width', filled: 'border-width', borderless: 'border-width-none', underlined: 'border-width-none', default: 'border-width' },
    },
    persistentStates: { disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', border: 'border-disabled' } } },
    previewStates: {},
    statePseudo: { disabled: '[data-disabled]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', height: 'height', paddingX: 'paddingX' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [],
};
