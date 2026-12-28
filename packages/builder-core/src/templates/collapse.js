import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Collapse (antd Collapse): one bordered list of Collapse Panels, three to start; the Plus row adds one. The panels touch, each panel's bottom line the divider (the last
// has none). Bordered (default on) draws the outer border and the rounded corners; off, no outer border (antd's borderless); both sit on the subtle fill. Ghost drops every border
// and fill. Accordion opens one panel at a time (Play). Expand icon position and Collapsible (header | icon | disabled) are the panels' defaults; a panel may change its own.
// Size is the five Midas steps (antd's small, middle and large are xs to xl). A new panel takes the Size.

/** @type {TemplateSchema} */
export const COLLAPSE = {
    id: 'antd-collapse',
    name: 'Collapse',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 400,
    // The root clips its panels to its rounded corners.
    clipsContent: true,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        bordered: { source: 'literal', type: 'boolean', default: true },
        ghost: { source: 'literal', type: 'boolean', default: false },
        accordion: { source: 'literal', type: 'boolean', default: false },
        expandIconPosition: { source: 'literal', type: 'enum', options: ['start', 'end'], labels: { start: 'Start', end: 'End' }, default: 'start', control: 'segmented' },
        collapsible: { source: 'literal', type: 'enum', options: ['header', 'icon', 'disabled'], labels: { header: 'Header', icon: 'Icon', disabled: 'Disabled' }, default: 'header' },
        borderless: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'bordered', is: false }, { prop: 'ghost', is: false }] } } },
        framed: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'bordered', is: true }, { prop: 'ghost', is: false }] } } },
    },
    // The export takes antd's items too ({ key, label, extra, children }): activeKey holds the open panels, one while Accordion.
    keyed: { slot: 'items', value: 'activeKey', initial: 'defaultActiveKey', change: 'onChange', shape: 'either', many: { unless: 'accordion' }, on: 'open', open: 'onOpenChange', fields: ['label', 'extra'], body: true, last: 'last' },
    slots: [
        {
            id: 'items', name: 'Panel', description: 'The panels of the list', holds: 'instance', accepts: ['antd-collapse-panel'], onlyAccepts: true, min: 1, showEmpty: true, fill: true, fillCounter: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-collapse-panel', follow: { size: 'size' } }], start: 3,
            propagate: { accordion: 'accordion', expandIconPosition: 'expandIconPosition', collapsible: 'collapsible', bordered: 'bordered', ghost: 'ghost' },
            // The last panel draws no divider under it: the list's border closes it.
            lastBy: { prop: 'last' },
        },
    ],
    tokens: {
        fromSize: ['radius', 'borderWidth', 'borderNone', 'border', 'bg', 'bgBorderless', 'transparent'],
    },
    tokenKinds: { radius: 'length', borderWidth: 'length', borderNone: 'length', border: 'color', bg: 'color', bgBorderless: 'color', transparent: 'color' },
    tokenRoles: {
        radius: 'radius-lg',
        borderWidth: 'border-width',
        borderNone: 'border-width-none',
        border: 'border',
        // antd: the list sits on the subtle fill (colorFillAlter), bordered or not.
        bg: 'bg-subtle',
        bgBorderless: 'bg-subtle',
        transparent: 'transparent',
    },
    // Bordered draws the outer border; borderless sits on the subtle fill with no border; ghost has neither.
    persistentStates: {
        framed: { prop: 'framed', tokens: {}, marker: true },
        borderless: { prop: 'borderless', tokens: { bg: 'bgBorderless', borderWidth: 'borderNone' }, marker: true },
        ghost: { prop: 'ghost', tokens: { borderWidth: 'borderNone', bg: 'transparent' }, marker: true },
    },
    previewStates: {},
    statePseudo: { framed: '[data-framed]', borderless: '[data-borderless]', ghost: '[data-ghost]' },
    parts: [],
    playOnly: [],
    display: {
        // The padding is the border's width: the border is a real one (it clips the panels at the corners) and the panels sit inside it, as on the canvas.
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'borderWidth', paddingY: 'borderWidth' },
    },
    events: [],
};
