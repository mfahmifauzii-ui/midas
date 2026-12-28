import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Progress (antd Progress): `type` line or circle, `percent` 0 to 100, `showInfo` (the percent text, or the status icon) and `status` normal | success | exception.
// Line: a rail (railBox) whose filled part is as wide as the percent's share of it (the Slider's `ratio` with no thumb, measured on railBox), the info after it. Circle: a ring
// track and a ring that sweeps from the top to the percent (the Steps' percent ring: an arc part whose sweep the prop gives), the info centred in it. The info is the
// `format` text with {percent} replaced (antd's format), a success or exception replaces it with antd's icon: filled check or cross after a line, a plain one in a circle.
// The root hugs a circle and keeps the line's 240 width. Size: the rail's height, the circle's width (antd small 60 and default 120 are sm (64, the nearest step) and md), the text styles.
// Dashboard is the circle open 75 degrees at the bottom (an arc's `span`); success.percent (Success percent) draws the first part in the success colour.
// Steps (antd's steps) is the line as that many blocks.
// A normal Progress at 100 is a success, as antd's. Strokelinecap (round by default), gapDegree and gapPosition are antd's. Status active sweeps a light along the bar (`shine`, a loop). Not built: gradients.

// antd's statuses: active is the normal colour with a light that sweeps along the bar.
/** antd's progress-active keyframes: the light grows from the start, at 0.1 then 0.5 opacity, and is gone at the end. */
const SHINE = { seconds: 2.4, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', delayMs: 0, frames: [{ at: 0, props: { width: '0%', opacity: 0.1 } }, { at: 20, props: { width: '0%', opacity: 0.5 } }, { at: 100, props: { width: '100%', opacity: 0 } }] };
const STATUSES = ['normal', 'success', 'exception', 'active'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const line = { prop: 'type', is: 'line' }, circle = { prop: 'type', is: 'circle' }, dashboard = { prop: 'type', is: 'dashboard' };
const round = { any: [circle, dashboard] };
// antd's dashboard: a circle open at the bottom by 75 degrees, starting at its left end (127.5 degrees clockwise from the right).
const GAP_DEGREES = 75, DASH_START = 90 + GAP_DEGREES / 2, DASH_SPAN = Math.round((360 - GAP_DEGREES) / 360 * 1e4) / 100;
const hasSuccess = { prop: 'hasSuccess', is: true };

/** @type {TemplateSchema} */
export const PROGRESS = {
    id: 'antd-progress',
    name: 'Progress',
    primarySlot: 'lineText',
    element: { percentPlace: 'lineText', tag: 'div', attrs: { role: 'progressbar' }, blockClickProps: [], strokeParts: ['railBox', 'fill', 'successFill', 'shine', 'segment'] },
    anatomy: [
        { id: 'railBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: { all: [line, { prop: 'hasSteps', is: false }] } },
        // antd's steps: the line as that many blocks, the first of them filled by the percent's share (made by the studio's sync, `segments`).
        { id: 'stepsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { all: [line, { prop: 'hasSteps', is: true }] } },
        // antd's success segment: the first part of the bar, in the success colour.
        { id: 'successFill', kind: 'frame', parent: 'railBox', layout: 'none', managed: true, shownWhen: { all: [line, hasSuccess] } },
        { id: 'fill', kind: 'frame', parent: 'railBox', layout: 'none' },
        // antd's active bar: a light from the start of the bar that grows along it and fades (Play and the export; on the canvas it rests at no width).
        { id: 'shine', kind: 'frame', parent: 'fill', layout: 'none', managed: true, shownWhen: { all: [line, { prop: 'status', is: 'active' }] }, loop: SHINE },
        { id: 'lineText', kind: 'text', optional: true, managed: true, typography: 'line', text: { percent: { value: 'percent', format: 'format' } }, shownWhen: { all: [line, { prop: 'textShown', is: true }] } },
        { id: 'lineSuccess', kind: 'glyph', glyph: 'feedbackSuccess', optional: true, managed: true, shownWhen: { all: [line, { prop: 'successShown', is: true }] } },
        { id: 'lineException', kind: 'glyph', glyph: 'feedbackError', optional: true, managed: true, shownWhen: { all: [line, { prop: 'exceptionShown', is: true }] } },
        // The circle: the rings lie over a cell as big as they are, which centres the info.
        { id: 'circleBox', kind: 'frame', layout: 'none', managed: true, shownWhen: round },
        { id: 'circleCell', kind: 'frame', parent: 'circleBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: round },
        { id: 'circleText', kind: 'text', parent: 'circleCell', optional: true, managed: true, typography: 'circle', text: { percent: { value: 'percent', format: 'format' } }, shownWhen: { all: [round, { prop: 'textShown', is: true }] } },
        { id: 'circleSuccess', kind: 'glyph', glyph: 'checkmark', parent: 'circleCell', optional: true, managed: true, shownWhen: { all: [{ prop: 'roundType', is: true }, { prop: 'successShown', is: true }] } },
        { id: 'circleException', kind: 'glyph', glyph: 'cross', parent: 'circleCell', optional: true, managed: true, shownWhen: { all: [{ prop: 'roundType', is: true }, { prop: 'exceptionShown', is: true }] } },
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
        type: { source: 'literal', type: 'enum', options: ['line', 'circle', 'dashboard'], default: 'line', dataAttr: true, nodes: [{ key: 'root', field: 'widthSizing', values: { line: 'fixed', circle: 'hug', dashboard: 'hug' } }] },
        percent: { source: 'literal', type: 'number', default: 40 },
        // antd's success.percent: the share drawn in the success colour from the start (none while empty).
        successPercent: { source: 'literal', type: 'number', default: null },
        hasSuccess: { source: 'literal', type: 'boolean', default: false, derived: { value: 'successPercent', limit: 0, cmp: 'gte' } },
        // antd's steps: a line of that many blocks (none while empty).
        steps: { source: 'literal', type: 'number', default: null, visibleIf: line },
        hasSteps: { source: 'literal', type: 'boolean', default: false, derived: { value: 'steps', limit: 1, cmp: 'gte' } },
        // A circle or a dashboard: the root says it, so the icons in the ring can follow it.
        roundType: { source: 'literal', type: 'boolean', default: false, derived: { when: round } },
        status: { source: 'literal', type: 'enum', options: STATUSES, default: 'normal' },
        // antd's strokeLinecap: round ends on the bar and the rings (butt and square are cut straight; a square ring end runs on by half its width).
        strokeLinecap: { source: 'literal', type: 'enum', options: ['round', 'butt', 'square'], default: 'round' },
        squareEnds: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'strokeLinecap', is: 'butt' }, { prop: 'strokeLinecap', is: 'square' }] } } },
        // antd's gapDegree and gapPosition: a dashboard's opening and its side.
        gapDegree: { source: 'literal', type: 'number', default: 75, visibleIf: dashboard },
        gapPosition: { source: 'literal', type: 'enum', options: ['bottom', 'top', 'left', 'right'], default: 'bottom', visibleIf: dashboard },
        showInfo: { source: 'literal', type: 'boolean', default: true },
        // antd's format: the text of the info, {percent} the percent.
        format: { source: 'literal', type: 'string', default: '{percent}%', visibleIf: { prop: 'showInfo', is: true } },
        // antd: a normal progress at 100 or more is a success.
        full: { source: 'literal', type: 'boolean', default: false, derived: { value: 'percent', limit: 100, cmp: 'gte' } },
        isSuccess: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'status', is: 'success' }, { all: [{ prop: 'status', is: 'normal' }, { prop: 'full', is: true }] }] } } },
        isException: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'exception' } } },
        textShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'status', is: 'normal' }, { prop: 'full', is: false }] } } },
        successShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'isSuccess', is: true }] } } },
        exceptionShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showInfo', is: true }, { prop: 'status', is: 'exception' }] } } },
    },
    segments: { count: 'steps', value: 'percent', box: 'stepsBox', on: 'fill', off: 'track', width: 'stepWidth', height: 'trackHeight' },
    ratio: { min: 0, max: 100, rail: 'railBox', layers: [{ layer: 'successFill', to: 'successPercent' }, { layer: 'fill', to: 'percent', from: 'successPercent', fromIf: 'hasSuccess' }] },
    tokens: {
        fromSize: ['trackHeight', 'barRadius', 'barRadiusNone', 'shineWidth', 'stepWidth', 'stepGap', 'gap', 'circleSize', 'lineTypography', 'circleTypography', 'lineGlyph', 'circleGlyph'],
        fromColor: ['track', 'fill', 'shine', 'fill-success', 'fill-exception', 'fg'],
    },
    tokenKinds: {
        trackHeight: 'length', barRadius: 'length', barRadiusNone: 'length', shineWidth: 'length', stepWidth: 'length', stepGap: 'length', gap: 'length', circleSize: 'length', lineTypography: 'typography', circleTypography: 'typography', lineGlyph: 'length', circleGlyph: 'length',
        track: 'color', fill: 'color', shine: 'color', 'fill-success': 'color', 'fill-exception': 'color', fg: 'color',
    },
    tokenRoles: {
        trackHeight: spaceLadder([4, 6, 8, 10, 12]),
        // The bar's ends: round (its height as the radius), or straight.
        barRadius: spaceLadder([4, 6, 8, 10, 12]), barRadiusNone: 'space-0',
        // The active light at rest: no width (its loop grows it).
        shineWidth: 'space-0',
        gap: spaceLadder([8, 8, 8, 8, 8]),
        // antd's step block: 14 across (2 at small), 2 apart.
        stepWidth: spaceLadder([2, 2, 14, 14, 16]),
        stepGap: spaceLadder([2, 2, 2, 2, 2]),
        // antd's small circle is 60 and its default 120: the nearest Primitives step for sm is 64.
        circleSize: spaceLadder([48, 64, 120, 140, 160]),
        lineTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        circleTypography: roleLadder(['text-sm', 'text-lg', 'text-xl', 'text-xl', 'text-xl']),
        lineGlyph: spaceLadder([12, 12, 14, 16, 16]),
        circleGlyph: spaceLadder([12, 16, 20, 20, 20]),
        track: 'fill-secondary', fill: 'brand', shine: 'bg', 'fill-success': 'preset-success-solid', 'fill-exception': 'preset-danger-solid', fg: 'fg',
    },
    // The status's colour: the fill and the icons take the success or the error colour.
    persistentStates: {
        ...Object.fromEntries(['success', 'exception'].map(s => [`is${cap(s)}`, { prop: `is${cap(s)}`, tokens: { fill: `fill-${s}` }, marker: true }])),
        // The icons stand in for the text: markers, so Play and the export say them on the root.
        successShown: { prop: 'successShown', tokens: {}, marker: true },
        roundType: { prop: 'roundType', tokens: {}, marker: true },
        squareEnds: { prop: 'squareEnds', tokens: { barRadius: 'barRadiusNone' }, marker: true },
        exceptionShown: { prop: 'exceptionShown', tokens: {}, marker: true },
    },
    previewStates: {},
    statePseudo: { isSuccess: '[data-is-success]', isException: '[data-is-exception]', successShown: '[data-success-shown]', roundType: '[data-round-type]', squareEnds: '[data-square-ends]', exceptionShown: '[data-exception-shown]' },
    parts: [
        { id: 'trackRing', kind: 'frame', parent: 'circleBox', shownWhen: circle, tokens: { colour: 'track', disabledColour: 'track', size: 'circleSize' }, arc: { size: 120, start: -90, sweep: 100, ratio: 88, width: 0 } },
        { id: 'fillRing', kind: 'frame', parent: 'circleBox', shownWhen: circle, tokens: { colour: 'fill', disabledColour: 'fill', size: 'circleSize' }, arc: { size: 120, start: -90, sweep: 100, ratio: 88, width: 0, sweepBy: 'percent', capBy: 'strokeLinecap' } },
        { id: 'successRing', kind: 'frame', parent: 'circleBox', shownWhen: { all: [circle, hasSuccess] }, tokens: { colour: 'fill-success', disabledColour: 'fill-success', size: 'circleSize' }, arc: { size: 120, start: -90, sweep: 100, ratio: 88, width: 0, sweepBy: 'successPercent', capBy: 'strokeLinecap' } },
        { id: 'trackDash', kind: 'frame', parent: 'circleBox', shownWhen: dashboard, tokens: { colour: 'track', disabledColour: 'track', size: 'circleSize' }, arc: { size: 120, start: DASH_START, sweep: DASH_SPAN, ratio: 88, width: 0, gapBy: { degree: 'gapDegree', position: 'gapPosition' }, capBy: 'strokeLinecap' } },
        { id: 'fillDash', kind: 'frame', parent: 'circleBox', shownWhen: dashboard, tokens: { colour: 'fill', disabledColour: 'fill', size: 'circleSize' }, arc: { size: 120, start: DASH_START, sweep: DASH_SPAN, ratio: 88, width: 0, sweepBy: 'percent', gapBy: { degree: 'gapDegree', position: 'gapPosition' }, capBy: 'strokeLinecap' } },
        { id: 'successDash', kind: 'frame', parent: 'circleBox', shownWhen: { all: [dashboard, hasSuccess] }, tokens: { colour: 'fill-success', disabledColour: 'fill-success', size: 'circleSize' }, arc: { size: 120, start: DASH_START, sweep: DASH_SPAN, ratio: 88, width: 0, sweepBy: 'successPercent', gapBy: { degree: 'gapDegree', position: 'gapPosition' }, capBy: 'strokeLinecap' } },
    ],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        railBox: { fill: 'track', radius: 'barRadius', height: 'trackHeight' },
        stepsBox: { gap: 'stepGap' },
        fill: { fill: 'fill', radius: 'barRadius', height: 'trackHeight' },
        successFill: { fill: 'fill-success', radius: 'barRadius', height: 'trackHeight' },
        shine: { fill: 'shine', radius: 'barRadius', height: 'trackHeight', width: 'shineWidth' },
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
        successRing: { size: 'circleSize' },
        trackDash: { size: 'circleSize' },
        fillDash: { size: 'circleSize' },
        successDash: { size: 'circleSize' },
    },
    events: [],
};
