import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Slider (antd Slider): a rail with a filled part and a ringed thumb; Range adds a second thumb and a lead space before the first. The layers are frames in the rail's row
// (lead, first thumb, fill, thumb); the node model has no percentage width, so the studio writes the lead's and the fill's width as px from the value and the rail's width
// (`ratio`, ratio.js), and the export writes the same share as a custom property. Vertical (antd's vertical) stands the slider up: its own rail (`railV`, the minimum at the
// bottom: its layers top down, at the column's end) whose layers take a share of its height (`ratio.vertical`), 240 tall. Marks (antd's marks, `value:label` by commas) are labels at their
// points, under the rail or beside it, placed by the studio's sync and drawn from the same list by the export (slider-marks.js). Size sets the rail's height and the thumb.
// Disabled mutes everything; Active is the pressed look (a preview state). In Play a drag on the rail sets the value in whole Steps (a range moves the nearer thumb), the
// arrow keys, Page Up and Down, Home and End step it, and Shift moves a range's first thumb (slider-play.js); the export draws the value.
// Each mark puts a dot on the rail, ringed in the primary colour while the filled part reaches it; Included off leaves the rail one colour.
// Tooltip (on, antd's) shows the value by the thumb while it is hovered, focused or dragged, in Play and the export, in its Format and on its Placement.
// Reverse (antd's) runs each rail from its other end: the canvas turns the rail round and packs it at its other end (the studio's sync), the stylesheet
// reverses its direction, Play reads the pointer from that end, and the marks sit mirrored.

const across = { prop: 'vertical', is: false }, down = { prop: 'vertical', is: true };
const marked = { prop: 'marks', empty: false };

/** @type {TemplateSchema} */
export const SLIDER = {
    id: 'antd-slider',
    name: 'Slider',
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'slider' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'rail', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: across },
        { id: 'lead', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: { all: [across, { prop: 'range', is: true }] } },
        { id: 'thumbStart', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: { all: [across, { prop: 'range', is: true }] } },
        { id: 'fill', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: across },
        { id: 'thumb', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: across },
        // Standing up the minimum is at the bottom: the column holds the layers top down (thumb, fill, first thumb, lead) at its end.
        { id: 'railV', kind: 'frame', layout: 'vertical', primaryAlign: 'end', counterAlign: 'center', fillV: true, managed: true, shownWhen: down },
        { id: 'thumbV', kind: 'frame', parent: 'railV', layout: 'none', managed: true, shownWhen: down },
        { id: 'fillV', kind: 'frame', parent: 'railV', layout: 'none', managed: true, shownWhen: down },
        { id: 'thumbStartV', kind: 'frame', parent: 'railV', layout: 'none', managed: true, shownWhen: { all: [down, { prop: 'range', is: true }] } },
        { id: 'leadV', kind: 'frame', parent: 'railV', layout: 'none', managed: true, shownWhen: { all: [down, { prop: 'range', is: true }] } },
        // The marks' labels: placed at their points by the studio's sync (absolutely, in a frame as long as the rail).
        { id: 'marksBox', kind: 'frame', layout: 'none', fill: true, managed: true, shownWhen: { all: [across, marked] } },
        { id: 'marksBoxV', kind: 'frame', layout: 'none', fillV: true, managed: true, shownWhen: { all: [down, marked] } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // 240 on the canvas: the rail's width is the designer's.
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        min: { source: 'literal', type: 'number', default: 0 },
        max: { source: 'literal', type: 'number', default: 100 },
        // A step is a whole number of the scale: the value moves in whole steps from the minimum (a drag or a key). Empty (antd's step null): only to the marks.
        step: { source: 'literal', type: 'number', default: 1 },
        value: { source: 'literal', type: 'number', default: 40 },
        range: { source: 'literal', type: 'boolean', default: false },
        start: { source: 'literal', type: 'number', default: 20, visibleIf: { prop: 'range', is: true } },
        // Standing up: the root lays the rail and the marks side by side, hugs across and is 240 tall.
        vertical: {
            source: 'literal', type: 'boolean', default: false, nodes: [
                { key: 'root', field: 'layout', values: { true: 'horizontal', false: 'vertical' } },
                { key: 'root', field: 'height', values: { true: 240, false: null } },
            ],
        },
        // Read from vertical, never stored: a standing slider hugs across (its own root attribute: the layout's writer says `data-vertical` with a value).
        upright: { source: 'literal', type: 'boolean', default: false, derived: { when: down }, node: { key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fixed' } } },
        // antd's marks: `value:label` by commas (0:0°C, 26:26°C, 100:100°C); each also puts a dot on the rail.
        marks: { source: 'literal', type: 'string', default: '' },
        // antd's tooltip: the value in a bubble over the thumb while it is hovered, focused or dragged (Play and the export).
        tooltip: { source: 'literal', type: 'boolean', default: true },
        // antd's tooltip.formatter as a text ({value} is the value) and tooltip.placement (auto: above a slider across, to the right of one standing up).
        tooltipFormat: { source: 'literal', type: 'string', default: '{value}', visibleIf: { prop: 'tooltip', is: true } },
        tooltipPlacement: { source: 'literal', type: 'enum', options: ['auto', 'top', 'bottom', 'left', 'right'], default: 'auto', dataAttr: true, visibleIf: { prop: 'tooltip', is: true } },
        // antd's included: the part from the start to the value is filled (off: the rail stays one colour and no dot is reached).
        included: { source: 'literal', type: 'boolean', default: true },
        excluded: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'included', is: false } } },
        // antd's reverse: the minimum at the right (at the top standing up).
        reverse: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    // The share a layer covers is written as its width: the lead from the minimum to the first thumb, the fill from the first thumb (the minimum when single) to the value.
    // Play: the scale and the layers a drag and the keys move (slider-play.js; the parts are lead, first thumb, fill, thumb, in that order).
    slider: {
        min: 'min', max: 'max', step: 'step', value: 'value', start: 'start', range: 'range', vertical: 'vertical', reverse: 'reverse', rail: 'rail', railV: 'railV',
        parts: ['lead', 'thumbStart', 'fill', 'thumb'], hold: { size: 'thumbHoldSize', halo: 'thumb-halo', haloWidth: 'thumbHaloWidth' }, partsV: ['leadV', 'thumbStartV', 'fillV', 'thumbV'],
        tip: { when: 'tooltip', format: 'tooltipFormat', placement: 'tooltipPlacement', bg: 'tip-bg', fg: 'tip-fg', paddingX: 'tipPaddingX', paddingY: 'tipPaddingY', radius: 'tipRadius', gap: 'tipGap', typography: 'tipTypography', shadow: 'tip-shadow' },
        marks: { prop: 'marks', box: 'marksBox', boxV: 'marksBoxV', typography: 'markTypography', fg: 'markFg', included: 'included', dot: { size: 'dotSize', width: 'dotBorderWidth', bg: 'dot-bg', border: 'dot-border', borderActive: 'dot-border-active' } },
    },
    ratio: {
        min: 'min', max: 'max', rail: 'rail', thumb: 'thumb', double: 'range', layers: [{ layer: 'lead', to: 'start' }, { layer: 'fill', to: 'value', from: 'start', fromIf: 'range' }],
        vertical: { when: 'vertical', rail: 'railV', thumb: 'thumbV', layers: [{ layer: 'leadV', to: 'start' }, { layer: 'fillV', to: 'value', from: 'start', fromIf: 'range' }] },
    },
    tokens: {
        fromSize: ['trackHeight', 'thumbSize', 'thumbHoldSize', 'thumb-halo', 'thumbHaloWidth', 'thumbBorderWidth', 'track-hover', 'tip-shadow', 'gap', 'markHeight', 'markWidth', 'markTypography', 'dotSize', 'dotBorderWidth', 'dot-bg', 'dot-border', 'dot-border-active', 'tip-bg', 'tip-fg', 'tipPaddingX', 'tipPaddingY', 'tipRadius', 'tipGap', 'tipTypography', 'track', 'fill', 'fill-active', 'fill-disabled', 'thumb-bg', 'thumb-border', 'thumb-border-active', 'thumb-border-disabled', 'track-disabled', 'markFg'],
    },
    tokenKinds: {
        trackHeight: 'length', thumbSize: 'length', thumbHoldSize: 'length', 'thumb-halo': 'color', thumbHaloWidth: 'length', thumbBorderWidth: 'length', 'track-hover': 'color', 'tip-shadow': 'dropShadow', gap: 'length', markHeight: 'length', markWidth: 'length', markTypography: 'typography',
        'tip-bg': 'color', 'tip-fg': 'color', tipPaddingX: 'length', tipPaddingY: 'length', tipRadius: 'length', tipGap: 'length', tipTypography: 'typography',
        dotSize: 'length', dotBorderWidth: 'length', 'dot-bg': 'color', 'dot-border': 'color', 'dot-border-active': 'color',
        track: 'color', fill: 'color', 'fill-active': 'color', 'fill-disabled': 'color', 'thumb-bg': 'color', 'thumb-border': 'color', 'thumb-border-active': 'color', 'thumb-border-disabled': 'color', 'track-disabled': 'color', markFg: 'color',
    },
    // antd 6: a 4px rail on the tertiary fill, a light primary track, a handle of 10px inside a 2px light ring (the primary ring while held; antd's growth to 12 is not built).
    tokenRoles: {
        trackHeight: spaceLadder([4, 4, 4, 6, 6]),
        thumbSize: spaceLadder([12, 12, 14, 16, 18]),
        // antd: a held handle is 2px larger (handleSizeHover) with a 6px halo of the primary at 20%.
        thumbHoldSize: spaceLadder([14, 14, 16, 18, 20]),
        'thumb-halo': 'outline',
        thumbHaloWidth: 'space-6',
        thumbBorderWidth: 'space-2',
        gap: spaceLadder([4, 6, 8, 8, 10]),
        // The marks' frames: a line of their text along the rail; beside a standing rail, room for a label.
        markHeight: spaceLadder([12, 16, 20, 20, 24]),
        markWidth: spaceLadder([32, 40, 48, 48, 56]),
        markTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        track: 'fill-tertiary',
        'track-hover': 'fill-secondary',
        fill: 'preset-primary-border',
        'fill-active': 'brand-border-hover',
        'fill-disabled': 'bg-disabled',
        'thumb-bg': 'bg',
        'thumb-border': 'preset-primary-border',
        'thumb-border-active': 'brand',
        'thumb-border-disabled': 'fg-disabled',
        'track-disabled': 'bg-disabled',
        markFg: 'fg-tertiary',
        // antd's dot: 8 across with a 2 px ring, the quiet border at rest and the primary once the value reaches it.
        dotSize: spaceLadder([6, 8, 8, 10, 12]),
        dotBorderWidth: 'space-2',
        'dot-bg': 'bg', 'dot-border': 'border-secondary', 'dot-border-active': 'preset-primary-border',
        // The value bubble: the Tooltip's colours, padding, corners and text.
        'tip-bg': 'bg-spotlight', 'tip-fg': 'solid-text', 'tip-shadow': 'shadow-popover', tipPaddingX: spaceLadder([6, 8, 8, 10, 12]), tipPaddingY: spaceLadder([4, 4, 6, 8, 8]), tipRadius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        tipGap: spaceLadder([4, 6, 8, 8, 10]), tipTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-base', 'text-lg']),
    },
    persistentStates: {
        // Not included: the fill takes the rail's colour.
        excluded: { prop: 'excluded', tokens: { fill: 'track' }, marker: true },
        reverse: { prop: 'reverse', tokens: {}, marker: true },
        disabled: { prop: 'disabled', tokens: { track: 'track-disabled', fill: 'fill-disabled', 'thumb-border': 'thumb-border-disabled' } },
    },
    previewStates: {
        hover: { track: 'track-hover', fill: 'fill-active' },
        active: { track: 'track-hover', fill: 'fill-active', 'thumb-border': 'thumb-border-active' },
    },
    statePseudo: { excluded: '[data-excluded]', reverse: '[data-reverse]', disabled: ':disabled', hover: ':hover', active: ':active' },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
        { id: 'active', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows the pressed look' },
        { id: 'tooltip', reason: 'the value bubble shows while a thumb is hovered, focused or dragged: a pointer state; the canvas shows the rest' },
    ],
    display: {
        root: { gap: 'gap' },
        rail: { fill: 'track', radius: 'trackHeight', height: 'trackHeight' },
        fill: { fill: 'fill', radius: 'trackHeight', height: 'trackHeight' },
        thumb: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'thumbBorderWidth', radius: 'thumbSize', size: 'thumbSize' },
        thumbStart: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'thumbBorderWidth', radius: 'thumbSize', size: 'thumbSize' },
        lead: { height: 'trackHeight' },
        railV: { fill: 'track', radius: 'trackHeight', width: 'trackHeight' },
        fillV: { fill: 'fill', radius: 'trackHeight', width: 'trackHeight' },
        thumbV: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'thumbBorderWidth', radius: 'thumbSize', size: 'thumbSize' },
        thumbStartV: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'thumbBorderWidth', radius: 'thumbSize', size: 'thumbSize' },
        leadV: { width: 'trackHeight' },
        marksBox: { height: 'markHeight' },
        marksBoxV: { width: 'markWidth' },
    },
    events: [],
};
