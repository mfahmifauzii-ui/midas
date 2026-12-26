import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Progress (antd Progress): `type` line or circle, `percent` 0 to 100, `showInfo` (the percent text, or the status icon) and `status` normal | success | exception.
// Line: a rail (railBox) whose filled part is as wide as the percent's share of it (the Slider's `ratio` with no thumb, measured on railBox), the info after it. Circle: a ring
// track and a ring that sweeps from the top to the percent (the Steps' percent ring: an arc part whose sweep the prop gives), the info centred in it. The info is the
// `format` text with {percent} replaced (antd's format), a success or exception replaces it with antd's icon: filled check or cross after a line, a plain one in a circle.
// The root hugs a circle and keeps the line's 240 width. Size: the rail's height, the circle's width (antd small 60 and default 120 are sm (64, the nearest step) and md), the text styles.
// Not built: steps, the success segment, dashboard, gradients, the active shimmer, strokeLinecap (the ring's ends are square).

const STATUSES = ['normal', 'success', 'exception'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const line = { prop: 'type', is: 'line' }, circle = { prop: 'type', is: 'circle' };

/** @type {TemplateSchema} */
export const PROGRESS = {
    id: 'antd-progress',
    name: 'Progress',
    primarySlot: 'lineText',
    element: { tag: 'div', attrs: { role: 'progressbar' }, blockClickProps: [] },
    anatomy: [
        { id: 'railBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: line },
        { id: 'fill', kind: 'frame', parent: 'railBox', layout: 'none' },
        { id: 'lineText', kind: 'text', optional: true, managed: true, typography: 'line', text: { percent: { value: 'percent', format: 'format' } }, shownWhen: { all: [line, { prop: 'textShown', is: true }] } },
        { id: 'lineSuccess', kind: 'glyph', glyph: 'feedbackSuccess', optional: true, managed: true, shownWhen: { all: [line, { prop: 'successShown', is: true }] } },
        { id: 'lineException', kind: 'glyph', glyph: 'feedbackError', optional: true, managed: true, shownWhen: { all: [line, { prop: 'exceptionShown', is: true }] } },
        // The circle: the rings lie over a cell as big as they are, which centres the info.
        { id: 'circleBox', kind: 'frame', layout: 'none', managed: true, shownWhen: circle },
        { id: 'circleCell', kind: 'frame', parent: 'circleBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: circle },
        { id: 'circleText', kind: 'text', parent: 'circleCell', optional: true, managed: true, typography: 'circle', text: { percent: { value: 'percent', format: 'format' } }, shownWhen: { all: [circle, { prop: 'textShown', is: true }] } },
        { id: 'circleSuccess', kind: 'glyph', glyph: 'checkmark', parent: 'circleCell', optional: true, managed: true, shownWhen: { all: [circle, { prop: 'successShown', is: true }] } },
        { id: 'circleException', kind: 'glyph', glyph: 'cross', parent: 'circleCell', optional: true, managed: true, shownWhen: { all: [circle, { prop: 'exceptionShown', is: true }] } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // 240 on the canvas: the line's width is the designer's; a circle hugs its ring.
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The colours are the Color collection's one mode and the status markers below.
        color: { source: 'variable', collection: 'Color', modes: ['default'], defaultMode: 'default' },
        type: { source: 'literal', type: 'enum', options: ['line', 'circle'], default: 'line', dataAttr: true, nodes: [{ key: 'root', field: 'widthSizing', values: { line: 'fixed', circle: 'hug' } }] },
        percent: { source: 'literal', type: 'number', default: 40 },
        status: { source: 'literal', type: 'enum', options: STATUSES, default: 'normal' },
        showInfo: { source: 'literal', type: 'boolean', default: true },
        // antd's format: the text of the info, {percent} the percent.
        format: { source: 'literal', type: 'string', default: '{percent}%', visibleIf: { prop: 'showInfo', is: true } },
        isSuccess: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'success' } } },
        isException: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'exception' } } },
        textShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'status', is: 'normal' }] } } },
        successShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'status', is: 'success' }] } } },
        exceptionShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'status', is: 'exception' }] } } },
    },
    ratio: { min: 0, max: 100, rail: 'railBox', layers: [{ layer: 'fill', to: 'percent' }] },
    tokens: {
        fromSize: ['trackHeight', 'gap', 'circleSize', 'lineTypography', 'circleTypography', 'lineGlyph', 'circleGlyph'],
        fromColor: ['track', 'fill', 'fill-success', 'fill-exception', 'fg'],
    },
    tokenKinds: {
        trackHeight: 'length', gap: 'length', circleSize: 'length', lineTypography: 'typography', circleTypography: 'typography', lineGlyph: 'length', circleGlyph: 'length',
        track: 'color', fill: 'color', 'fill-success': 'color', 'fill-exception': 'color', fg: 'color',
    },
    tokenRoles: {
        trackHeight: spaceLadder([4, 6, 8, 10, 12]),
        gap: spaceLadder([8, 8, 8, 8, 8]),
        // antd's small circle is 60 and its default 120: the nearest Primitives step for sm is 64.
        circleSize: spaceLadder([48, 64, 120, 140, 160]),
        lineTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        circleTypography: roleLadder(['text-sm', 'text-lg', 'text-xl', 'text-xl', 'text-xl']),
        lineGlyph: spaceLadder([12, 12, 14, 16, 16]),
        circleGlyph: spaceLadder([12, 16, 20, 20, 20]),
        track: 'border-secondary', fill: 'brand', 'fill-success': 'preset-success-solid', 'fill-exception': 'preset-danger-solid', fg: 'fg',
    },
    // The status's colour: the fill and the icons take the success or the error colour.
    persistentStates: {
        ...Object.fromEntries(['success', 'exception'].map(s => [`is${cap(s)}`, { prop: `is${cap(s)}`, tokens: { fill: `fill-${s}` }, marker: true }])),
        // The icons stand in for the text: markers, so Play and the export say them on the root.
        successShown: { prop: 'successShown', tokens: {}, marker: true },
        exceptionShown: { prop: 'exceptionShown', tokens: {}, marker: true },
    },
    previewStates: {},
    statePseudo: { isSuccess: '[data-is-success]', isException: '[data-is-exception]', successShown: '[data-success-shown]', exceptionShown: '[data-exception-shown]' },
    parts: [
        { id: 'trackRing', kind: 'frame', parent: 'circleBox', shownWhen: circle, tokens: { colour: 'track', disabledColour: 'track', size: 'circleSize' }, arc: { size: 120, start: -90, sweep: 100, ratio: 88, width: 0 } },
        { id: 'fillRing', kind: 'frame', parent: 'circleBox', shownWhen: circle, tokens: { colour: 'fill', disabledColour: 'fill', size: 'circleSize' }, arc: { size: 120, start: -90, sweep: 100, ratio: 88, width: 0, sweepBy: 'percent' } },
    ],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        railBox: { fill: 'track', radius: 'trackHeight', height: 'trackHeight' },
        fill: { fill: 'fill', radius: 'trackHeight', height: 'trackHeight' },
        lineText: { fill: 'fg', typography: 'lineTypography' },
        lineSuccess: { fill: 'fill', size: 'lineGlyph' },
        lineException: { fill: 'fill', size: 'lineGlyph' },
        circleBox: { size: 'circleSize' },
        circleCell: { size: 'circleSize' },
        circleText: { fill: 'fg', typography: 'circleTypography' },
        circleSuccess: { fill: 'fill', size: 'circleGlyph' },
        circleException: { fill: 'fill', size: 'circleGlyph' },
        trackRing: { size: 'circleSize' },
        fillRing: { size: 'circleSize' },
    },
    events: [],
};
