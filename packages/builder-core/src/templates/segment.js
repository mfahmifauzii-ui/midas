import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { ICON_DEFS, ICON_DISPLAY, ICON_PROPS } from './icon-slots.js';
import { ICON_END, ICON_START } from './icon-slots.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Segment (an option of antd's Segmented): a label with an optional icon. Selected is exclusive in its box (a click in Play, or the Behavior tab's Selected, turns the
// others off) and raises the segment on the page colour with the primary text. The Segmented sets Fill (block), Stacked (vertical), Shape and Disabled. Size is the five
// Midas steps.

/** @type {TemplateSchema} */
export const SEGMENT = {
    id: 'antd-segment',
    name: 'Segment',
    primarySlot: 'label',
    sampleProps: { label: 'Option' },
    element: { tag: 'div', attrs: { role: 'radio' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { ...ICON_START },
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
        { ...ICON_END },
    ],
    icons: [...ICON_DEFS],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Option', node: { key: 'label', field: 'text' } },
        ...ICON_PROPS,
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        iconPlacement: { ...ICON_PROPS.iconPlacement, visibleIf: { prop: 'hasIcon', is: true } },
        // The track's block makes each segment fill its share, its vertical each fill the column (the track copies both).
        fill: { source: 'literal', type: 'boolean', default: false },
        stacked: { source: 'literal', type: 'boolean', default: false },
        shape: { source: 'literal', type: 'enum', options: ['default', 'round'], labels: { default: 'Default', round: 'Round' }, default: 'default', control: 'segmented' },
        fills: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'fill', is: true }, { prop: 'stacked', is: true }] } }, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } } },
        round: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'shape', is: 'round' } } },
        selected: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['minHeight', 'bg-hover', 'bg-active', 'fg-hover', 'shadow', 'shadow-selected', 'textTypography', 'paddingX', 'paddingY', 'gap', 'radius', 'radiusRound', 'iconSize', 'bg', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled'],
    },
    tokenKinds: {
        textTypography: 'typography', minHeight: 'length', 'bg-hover': 'color', 'bg-active': 'color', 'fg-hover': 'color', shadow: 'effect', 'shadow-selected': 'effect', paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', radiusRound: 'length', iconSize: 'length',
        bg: 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
    },
    // antd: an unselected segment is quiet text on the track, the selected one the container colour with the text colour.
    tokenRoles: {
        textTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        // antd's item: the control height less the track's two 2px paddings.
        minHeight: spaceLadder([12, 20, 28, 36, 44]),
        paddingX: spaceLadder([6, 8, 12, 12, 16]),
        paddingY: 'space-0',
        gap: 'gap-sm',
        radius: roleLadder(['radius-xs', 'radius-xs', 'radius-sm', 'radius', 'radius']),
        radiusRound: 'radius-full',
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        bg: 'transparent',
        'bg-hover': 'fill-secondary',
        'bg-active': 'fill',
        'fg-hover': 'fg',
        shadow: 'shadow-none',
        'shadow-selected': 'shadow-card-borderless',
        'bg-selected': 'bg',
        fg: 'fg-secondary',
        'fg-selected': 'fg',
        'fg-disabled': 'fg-disabled',
    },
    // Disabled is declared last, so it wins over selected.
    persistentStates: {
        round: { prop: 'round', tokens: { radius: 'radiusRound' }, marker: true },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected', shadow: 'shadow-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover', fg: 'fg-hover' }, active: { bg: 'bg-active', fg: 'fg-hover' } },
    statePseudo: { round: '[data-round]', selected: '[data-selected]', disabled: ':disabled', hover: ':hover', active: ':active' },
    // A click selects this segment and deselects the others in its box.
    // glideFill: the raised fill travels from the segment it left to the one clicked (Play only).
    toggle: { prop: 'selected', once: true, exclusive: true, glideFill: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap', minHeight: 'minHeight', shadow: 'shadow' },
        label: { fill: 'fg', typography: 'textTypography' },
        ...ICON_DISPLAY,
    },
    events: [],
};
