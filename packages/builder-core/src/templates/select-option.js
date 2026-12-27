import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Select Option (one option of a Select's list): a row as high as the cell and as wide as its list, holding its label. The selected option (active) takes the selected fill and text;
// an exclusive toggle, so a click in Play, or turning it on in the Behavior tab, turns the others off in the same box. Size is the one variable dimension.
// Ant Design structure only (components/select option).

/** @type {TemplateSchema} */
export const SELECT_OPTION = {
    id: 'antd-select-option',
    name: 'Select Option',
    primarySlot: 'label',
    sampleProps: { label: 'Option' },
    element: { tag: 'div', attrs: { role: 'option' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'option', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Option', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // The name of a group (antd option groups): it heads the options after it and is never chosen.
        heading: { source: 'literal', type: 'boolean', default: false },
        // An option in a group (set by its list, after a heading): antd's grouped option, indented twice the padding.
        grouped: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['cell', 'paddingX', 'paddingStart', 'paddingXGrouped', 'radius', 'optionTypography', 'selectedTypography', 'bg', 'bg-hover', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled', 'bg-heading', 'fg-heading', 'headingTypography'],
    },
    tokenKinds: { cell: 'length', paddingX: 'length', paddingStart: 'length', paddingXGrouped: 'length', radius: 'length', optionTypography: 'typography', selectedTypography: 'typography', bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color', 'bg-heading': 'color', 'fg-heading': 'color', headingTypography: 'typography' },
    // antd v6's select option at md (select/style/dropdown.js, token.js): controlHeight high, controlPaddingHorizontal across, borderRadiusSM, fontSize; hover is
    // controlItemBgHover, the selected one controlItemBgActive under colorText at fontWeightStrong; a group's title is colorTextDescription at fontSizeSM.
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        paddingX: spaceLadder([8, 10, 12, 14, 16]),
        // The start side apart: a grouped option takes twice the padding there only.
        paddingStart: spaceLadder([8, 10, 12, 14, 16]),
        paddingXGrouped: spaceLadder([16, 20, 24, 28, 32]),
        radius: roleLadder(['radius-xs', 'radius-xs', 'radius-sm', 'radius-sm', 'radius']),
        optionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        selectedTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong']),
        bg: 'transparent',
        'bg-hover': 'fill-tertiary',
        'bg-selected': 'brand-bg',
        fg: 'fg',
        'fg-selected': 'fg',
        'fg-disabled': 'fg-disabled',
        'bg-heading': 'transparent',
        'fg-heading': 'fg-tertiary',
        headingTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-sm', 'text-base']),
    },
    // The selected option: its own fill and text. Disabled dims the text and takes no click.
    persistentStates: {
        grouped: { prop: 'grouped', marker: true, tokens: { paddingStart: 'paddingXGrouped' } },
        heading: { prop: 'heading', tokens: { bg: 'bg-heading', fg: 'fg-heading', optionTypography: 'headingTypography' } },
        active: { prop: 'active', tokens: { bg: 'bg-selected', fg: 'fg-selected', optionTypography: 'selectedTypography' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {
        hover: { bg: 'bg-hover' },
        // Keyboard focus (:focus-visible) shows the option as hovered: the arrows move the focus through the list.
        focus: { bg: 'bg-hover' },
    },
    statePseudo: { grouped: '[data-grouped]', heading: '[data-heading]', active: '[data-active]', disabled: ':disabled', hover: ':hover', focus: ':focus-visible' },
    // Exclusive within its box: a click selects this option and clears the others (the Select's list).
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected', unless: 'heading' },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        // The option's height is the Size cell; its width fills the list (a bound width would fix it, so none is mapped).
        root: { height: 'cell', radius: 'radius', fill: 'bg', paddingStart: 'paddingStart', paddingEnd: 'paddingX' },
        label: { fill: 'fg', typography: 'optionTypography' },
    },
    events: [],
};
