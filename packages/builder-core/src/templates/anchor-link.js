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
    element: { tag: 'a', attrs: {}, disabledState: 'disabled', blockClickProps: [], ownHref: true },
    anatomy: [
        { id: 'label', kind: 'text', fill: true, typography: 'label' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Section', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Set by the Anchor (propagate): its direction.
        direction: { source: 'literal', type: 'enum', options: ['vertical', 'horizontal'], default: 'vertical' },
        isHorizontal: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'direction', is: 'horizontal' } } },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'lineWidth', 'noWidth', 'leftWidth', 'topWidth', 'rightWidth', 'bottomWidth', 'labelTypography', 'fg', 'fg-active', 'fg-disabled', 'indicator', 'indicator-active'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', lineWidth: 'length', noWidth: 'length', leftWidth: 'length', topWidth: 'length', rightWidth: 'length', bottomWidth: 'length', labelTypography: 'typography',
        fg: 'color', 'fg-active': 'color', 'fg-disabled': 'color', indicator: 'color', 'indicator-active': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([2, 4, 4, 6, 8]),
        lineWidth: 'tab-indicator-height',
        noWidth: 'border-width-none', leftWidth: 'tab-indicator-height', topWidth: 'border-width-none', rightWidth: 'border-width-none', bottomWidth: 'border-width-none',
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        fg: 'fg',
        'fg-active': 'brand',
        'fg-disabled': 'fg-disabled',
        indicator: 'split',
        'indicator-active': presetRole('primary', 'solid'),
    },
    // Active takes the brand text and ink line; disabled is declared last, so it wins.
    persistentStates: {
        active: { prop: 'active', tokens: { fg: 'fg-active', indicator: 'indicator-active' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
        // antd's horizontal anchor: the ink is the link's bottom side.
        horizontal: { prop: 'isHorizontal', tokens: { leftWidth: 'noWidth', bottomWidth: 'lineWidth' } },
    },
    previewStates: {},
    statePseudo: { horizontal: '[data-is-horizontal]', active: '[data-active]', disabled: ':disabled' },
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [],
    display: {
        root: { stroke: 'indicator', strokeWidth: 'lineWidth', strokeLeftWidth: 'leftWidth', strokeTopWidth: 'topWidth', strokeRightWidth: 'rightWidth', strokeBottomWidth: 'bottomWidth', paddingX: 'paddingX', paddingY: 'paddingY' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [],
};
