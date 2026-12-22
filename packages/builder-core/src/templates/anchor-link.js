import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Anchor Link (antd Anchor link): one link of an in-page navigation, a label with the ink line at its left edge (the root's own stroke on one side). The line rests in the quiet track
// colour and turns brand while the link is active, with the brand text. Active is exclusive in its box (a click in Play, or the Behavior tab's Active). Size sets the padding and the text
// style. The target of the link (scrolling to a frame) is not built: a click only marks the link. Ant Design structure only.

/** @type {TemplateSchema} */
export const ANCHOR_LINK = {
    id: 'antd-anchor-link',
    name: 'Anchor Link',
    primarySlot: 'label',
    sampleProps: { label: 'Section' },
    element: { tag: 'a', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', fill: true, typography: 'label' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootStrokeSides: 'left',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Section', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'lineWidth', 'labelTypography', 'fg', 'fg-active', 'fg-disabled', 'indicator', 'indicator-active'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', lineWidth: 'length', labelTypography: 'typography',
        fg: 'color', 'fg-active': 'color', 'fg-disabled': 'color', indicator: 'color', 'indicator-active': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([2, 4, 4, 6, 8]),
        lineWidth: 'tab-indicator-height',
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        fg: 'fg',
        'fg-active': presetRole('primary', 'text'),
        'fg-disabled': 'fg-disabled',
        indicator: 'border-secondary',
        'indicator-active': presetRole('primary', 'solid'),
    },
    // Active takes the brand text and ink line; disabled is declared last, so it wins.
    persistentStates: {
        active: { prop: 'active', tokens: { fg: 'fg-active', indicator: 'indicator-active' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { active: '[data-active]', disabled: ':disabled' },
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [],
    display: {
        root: { stroke: 'indicator', strokeWidth: 'lineWidth', paddingX: 'paddingX', paddingY: 'paddingY' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [],
};
