import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Step (an item of antd's Steps): the icon (the step's number; a check once it finishes, a cross on an error; a dot with the Steps' Progress dot), the title with its sub
// title beside it and the description under them, and the tail to the next step: after the title across, under the icon down. Status is antd's wait, process, finish or
// error, written by the Steps by place: process is the primary icon, finish the primary check on its subtle fill with a primary tail behind it, error the red cross with a
// red title, wait the quiet icon and title. The number is written by the Steps from its place and Initial. The last step draws no tail and hugs; every other step shares
// the row. Disabled mutes it. Size is the five Midas steps (antd's small and default are sm and md). The Steps also set antd's labelPlacement vertical (the step is a column:
// the icon centred on a line that runs through the row, the title and description centred under it), type navigation (no tails: an arrow to the next step, the current one
// underlined) and inline (small dots on the line, the title under them, no description), and percent (the process step's icon is outlined and a ring round it fills to the
// percent).

const glyphWhen = prop => ({ prop, is: true });

/** @type {TemplateSchema} */
export const STEP = {
    id: 'antd-step',
    name: 'Step',
    primarySlot: 'title',
    sampleProps: { title: 'Step title', number: '1' },
    element: { tag: 'li', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // The rail holds the icon, and under it the tail while the step runs down.
        // Under labels (labelBelow) the rail is a row across the step: the line from the step before, the icon, the line to the next.
        { id: 'rail', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fillV: true, hideWhen: 'dotAcross' },
        { id: 'leadLine', kind: 'frame', parent: 'rail', layout: 'none', fill: true, managed: true, shownWhen: { prop: 'labelBelow', is: true } },
        // The icon and the percent ring stacked in one cell (layout none): the ring lies over the icon's edge.
        { id: 'iconStack', kind: 'frame', parent: 'rail', layout: 'none' },
        { id: 'indicator', kind: 'frame', parent: 'iconStack', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        // The number is always held and hidden while the step shows a mark or a dot, so a click in Play that changes the status shows it again.
        { id: 'number', kind: 'text', parent: 'indicator', optional: true, managed: true, typography: 'number', shownWhen: { prop: 'number', empty: false }, hideWhen: 'hideNumber' },
        { id: 'check', kind: 'glyph', glyph: 'checkmark', parent: 'indicator', optional: true, managed: true, shownWhen: glyphWhen('showCheck') },
        { id: 'cross', kind: 'glyph', glyph: 'cross', parent: 'indicator', optional: true, managed: true, shownWhen: glyphWhen('showCross') },
        { id: 'tailV', kind: 'frame', parent: 'rail', layout: 'none', fillV: true, managed: true, shownWhen: { prop: 'tailDown', is: true } },
        { id: 'tailBelow', kind: 'frame', parent: 'rail', layout: 'none', fill: true, managed: true, shownWhen: { prop: 'labelBelow', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // The title row is as tall as the icon, so the title and the tail across sit on its middle.
        { id: 'titleRow', kind: 'frame', parent: 'textBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // A dot across sits in the title row, on the title's middle (the rail is not drawn then).
        { id: 'inlineDot', kind: 'frame', parent: 'titleRow', layout: 'none', managed: true, shownWhen: { prop: 'dotAcross', is: true } },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleRow', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'subTitle', name: 'Sub title', kind: 'text', parent: 'titleRow', optional: true, managed: true, typography: 'description', shownWhen: { prop: 'subTitle', empty: false } },
        { id: 'tail', kind: 'frame', parent: 'titleRow', layout: 'none', fill: true, managed: true, shownWhen: { prop: 'tailAcross', is: true } },
        // A navigation step's arrow to the next one (antd's navigation type), at the row's end: the tail before it is clear there.
        { id: 'navArrow', kind: 'glyph', glyph: 'chevronRight', parent: 'titleRow', optional: true, managed: true, shownWhen: { prop: 'navArrowShown', is: true } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'description', shownWhen: { all: [{ prop: 'description', empty: false }, { prop: 'inline', is: false }] } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // A navigation step is underlined (its bottom side alone; the width is 0 off the current step).
    rootStrokeSides: 'bottom',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The colours of a step are the Color collection's one mode and the states below; a single mode keeps every colour token in the collection its states swap.
        color: { source: 'variable', collection: 'Color', modes: ['default'], defaultMode: 'default' },
        status: { source: 'literal', type: 'enum', options: ['wait', 'process', 'finish', 'error'], labels: { wait: 'Wait', process: 'Process', finish: 'Finish', error: 'Error' }, default: 'wait', dataAttr: true },
        number: { source: 'literal', type: 'string', default: '1', node: { key: 'number', field: 'text' } },
        title: { source: 'literal', type: 'string', default: 'Step title', node: { key: 'title', field: 'text' } },
        subTitle: { source: 'literal', type: 'string', default: '', node: { key: 'subTitle', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Set by the Steps: its direction (vertical), its Progress dot (dot), and the last step by place (last; in the export, by the host).
        vertical: { source: 'literal', type: 'boolean', default: false },
        dot: { source: 'literal', type: 'boolean', default: false },
        last: { source: 'literal', type: 'boolean', default: false },
        // Set by the Steps: the first step by place, its labelPlacement (labelVertical), its type (inline, nav) and its percent (drawn on the process step).
        first: { source: 'literal', type: 'boolean', default: false },
        labelVertical: { source: 'literal', type: 'boolean', default: false },
        inline: { source: 'literal', type: 'boolean', default: false },
        nav: { source: 'literal', type: 'boolean', default: false },
        percent: { source: 'literal', type: 'number', default: null },
        dotted: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'dot', is: true }, { prop: 'inline', is: true }] } } },
        // The labels sit under the icons: labelPlacement vertical or the inline type, across, never with navigation.
        labelBelow: {
            source: 'literal', type: 'boolean', default: false,
            derived: { when: { all: [{ prop: 'vertical', is: false }, { prop: 'nav', is: false }, { any: [{ prop: 'labelVertical', is: true }, { prop: 'inline', is: true }] }] } },
            node: { key: 'root', field: 'layout', values: { true: 'vertical', false: 'horizontal' } },
            nodes: [
                { key: 'rail', field: 'layout', values: { true: 'horizontal', false: 'vertical' } },
                { key: 'rail', field: 'widthSizing', values: { true: 'fill', false: 'hug' } },
                { key: 'textBox', field: 'counterAlign', values: { true: 'center', false: 'start' } },
                { key: 'titleRow', field: 'primaryAlign', values: { true: 'center', false: 'start' } },
            ],
        },
        hasPercent: { source: 'literal', type: 'boolean', default: false, derived: { value: 'percent', limit: 0, cmp: 'gte' } },
        showPercent: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'hasPercent', is: true }, { prop: 'status', is: 'process' }, { prop: 'dotted', is: false }] } } },
        navArrowShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'nav', is: true }, { prop: 'last', is: false }] } } },
        navActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'nav', is: true }, { prop: 'status', is: 'process' }] } } },
        isProcess: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'process' } } },
        isFinish: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'finish' } } },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'error' } } },
        isWait: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'status', is: 'wait' } } },
        hideNumber: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'dotted', is: true }, { prop: 'status', is: 'finish' }, { prop: 'status', is: 'error' }] } } },
        showCheck: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dotted', is: false }, { prop: 'status', is: 'finish' }] } } },
        showCross: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dotted', is: false }, { prop: 'status', is: 'error' }] } } },
        dotAcross: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dotted', is: true }, { prop: 'vertical', is: false }, { prop: 'labelBelow', is: false }] } } },
        dotActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dotted', is: true }, { any: [{ prop: 'status', is: 'process' }, { prop: 'status', is: 'finish' }] }] } } },
        dotError: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dotted', is: true }, { prop: 'status', is: 'error' }] } } },
        tailAcross: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'last', is: false }, { prop: 'vertical', is: false }, { prop: 'labelBelow', is: false }] } } },
        tailDown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'last', is: false }, { prop: 'vertical', is: true }, { prop: 'nav', is: false }] } } },
        // A step that is not the last shares the row; the last one hugs (with the labels under the icons it shares the row too). Down the column every step takes its width.
        hugs: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'last', is: true }, { prop: 'vertical', is: false }, { prop: 'labelBelow', is: false }] } }, node: { key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fill' } } },
    },
    tokens: {
        fromSize: ['indicatorSize', 'dotSize', 'glyphSize', 'gap', 'titleGap', 'textGap', 'tailMin', 'tailThickness', 'contentPad', 'padNone', 'titleRowMin', 'rootPadY', 'navPadY', 'navLineWidth', 'navLineWidthOn', 'numberTypography', 'titleTypography', 'descriptionTypography', 'borderWidth', 'borderNone'],
        fromColor: ['ind-bg', 'ind-bg-ring', 'ind-bg-process', 'ind-bg-finish', 'ind-bg-error', 'ind-bg-dot', 'ind-border', 'ind-border-error', 'ind-fg', 'ind-fg-process', 'ind-fg-finish', 'ind-fg-error', 'tail-bg', 'tail-bg-finish', 'lead-bg', 'line-none', 'ring-bg', 'nav-line', 'fgTitle', 'fgTitleWait', 'fgTitleError', 'fgText', 'fg-disabled'],
    },
    tokenKinds: {
        indicatorSize: 'length', dotSize: 'length', glyphSize: 'length', gap: 'length', titleGap: 'length', textGap: 'length', tailMin: 'length', tailThickness: 'length', contentPad: 'length', padNone: 'length', titleRowMin: 'length', rootPadY: 'length', navPadY: 'length', navLineWidth: 'length', navLineWidthOn: 'length', borderWidth: 'length', borderNone: 'length',
        numberTypography: 'typography', titleTypography: 'typography', descriptionTypography: 'typography',
        'ind-bg': 'color', 'ind-bg-ring': 'color', 'ind-bg-process': 'color', 'ind-bg-finish': 'color', 'ind-bg-error': 'color', 'ind-bg-dot': 'color', 'ind-border': 'color', 'ind-border-error': 'color',
        'ind-fg': 'color', 'ind-fg-process': 'color', 'ind-fg-finish': 'color', 'ind-fg-error': 'color', 'tail-bg': 'color', 'tail-bg-finish': 'color', 'lead-bg': 'color', 'line-none': 'color', 'ring-bg': 'color', 'nav-line': 'color',
        fgTitle: 'color', fgTitleWait: 'color', fgTitleError: 'color', fgText: 'color', 'fg-disabled': 'color',
    },
    // antd: a 32 px icon (small 24), an 8 px dot, a 1 px tail at least 16 long, 8 between the icon and the title.
    tokenRoles: {
        indicatorSize: spaceLadder([20, 24, 32, 40, 48]),
        dotSize: spaceLadder([6, 8, 8, 10, 12]),
        glyphSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        titleGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
        tailMin: spaceLadder([12, 16, 16, 20, 24]),
        tailThickness: 'border-width',
        contentPad: spaceLadder([12, 16, 24, 28, 32]),
        padNone: 'padding-none',
        titleRowMin: spaceLadder([20, 24, 32, 40, 48]),
        // antd's navigation: 12 above and under the step, the current one underlined 2 thick (3 at the large steps).
        rootPadY: 'padding-none',
        navPadY: spaceLadder([4, 8, 12, 14, 16]),
        navLineWidth: 'border-width-none',
        navLineWidthOn: spaceLadder([2, 2, 2, 3, 3]),
        borderWidth: 'border-width',
        borderNone: 'border-width-none',
        numberTypography: roleLadder(['text-xs', 'text-xs', 'text-base', 'text-lg', 'text-xl']),
        titleTypography: roleLadder(['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-xl']),
        descriptionTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-base', 'text-lg']),
        'ind-bg': 'fill-secondary', 'ind-bg-ring': 'bg', 'ind-bg-process': 'brand', 'ind-bg-finish': 'preset-primary-subtle', 'ind-bg-error': 'preset-danger-solid', 'ind-bg-dot': 'border',
        'ind-border': 'transparent', 'ind-border-error': 'preset-danger-solid',
        'ind-fg': 'fg-secondary', 'ind-fg-process': 'bg', 'ind-fg-finish': 'brand', 'ind-fg-error': 'bg',
        'tail-bg': 'fg-disabled', 'tail-bg-finish': 'brand', 'lead-bg': 'fg-disabled', 'line-none': 'transparent', 'ring-bg': 'brand', 'nav-line': 'brand',
        fgTitle: 'fg', fgTitleWait: 'fg-tertiary', fgTitleError: 'preset-danger-solid', fgText: 'fg-tertiary', 'fg-disabled': 'fg-disabled',
    },
    // The status swaps the icon's fill, border and mark, the title's colour and a finished step's tail; a dot is the small solid icon; disabled is declared last, so it wins.
    persistentStates: {
        // A waiting step's title is quiet; declared first, so an error (which never holds with it) writes the title after it.
        isWait: { prop: 'isWait', tokens: { fgTitle: 'fgTitleWait' }, marker: true },
        // A step that is reached draws the line before its icon (labels under the icons) in the primary colour.
        isProcess: { prop: 'isProcess', tokens: { 'ind-bg': 'ind-bg-process', 'ind-fg': 'ind-fg-process', 'lead-bg': 'tail-bg-finish' }, marker: true },
        isFinish: { prop: 'isFinish', tokens: { 'ind-bg': 'ind-bg-finish', 'ind-fg': 'ind-fg-finish', 'tail-bg': 'tail-bg-finish', 'lead-bg': 'tail-bg-finish' }, marker: true },
        isError: { prop: 'isError', tokens: { 'ind-bg': 'ind-bg-error', 'ind-border': 'ind-border-error', 'ind-fg': 'ind-fg-error', fgTitle: 'fgTitleError', fgText: 'fgTitleError' }, marker: true },
        dotted: { prop: 'dotted', tokens: { indicatorSize: 'dotSize', 'ind-bg': 'ind-bg-dot', 'ind-border': 'ind-bg-dot' }, marker: true },
        // A dot is the primary colour once the step is reached, red on an error: declared after the dot, which takes the quiet colour.
        dotActive: { prop: 'dotActive', tokens: { 'ind-bg': 'ind-bg-process', 'ind-border': 'ind-bg-process' }, marker: true },
        dotError: { prop: 'dotError', tokens: { 'ind-bg': 'ind-border-error', 'ind-border': 'ind-border-error' }, marker: true },
        // antd's percent: the process icon is outlined and the ring round it is the primary colour.
        showPercent: { prop: 'showPercent', tokens: { 'ind-bg': 'ind-bg-ring', 'ind-border': 'tail-bg', 'ind-fg': 'ind-fg-finish' }, marker: true },
        // No line before the first step, none after the last.
        first: { prop: 'first', tokens: { 'lead-bg': 'line-none' }, marker: true },
        last: { prop: 'last', tokens: { 'tail-bg': 'line-none' }, marker: true },
        labelBelow: { prop: 'labelBelow', tokens: { titleRowMin: 'padNone' }, marker: true },
        inline: { prop: 'inline', tokens: { titleTypography: 'descriptionTypography' }, marker: true },
        nav: { prop: 'nav', tokens: { rootPadY: 'navPadY', 'tail-bg': 'line-none', contentPad: 'padNone' }, marker: true },
        navActive: { prop: 'navActive', tokens: { navLineWidth: 'navLineWidthOn' }, marker: true },
        dotAcross: { prop: 'dotAcross', tokens: {}, marker: true },
        vertical: { prop: 'vertical', tokens: {}, marker: true },
        showCheck: { prop: 'showCheck', tokens: {}, marker: true },
        showCross: { prop: 'showCross', tokens: {}, marker: true },
        hideNumber: { prop: 'hideNumber', tokens: {}, marker: true },
        navArrowShown: { prop: 'navArrowShown', tokens: {}, marker: true },
        disabled: { prop: 'disabled', tokens: { fgTitle: 'fg-disabled', fgText: 'fg-disabled', 'ind-fg': 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: {
        isProcess: '[data-is-process]', isFinish: '[data-is-finish]', isError: '[data-is-error]', isWait: '[data-is-wait]', dotted: '[data-dotted]', dotActive: '[data-dot-active]', dotError: '[data-dot-error]',
        showPercent: '[data-show-percent]', first: '[data-first]', last: '[data-last]', labelBelow: '[data-label-below]', inline: '[data-inline]', nav: '[data-nav]', navActive: '[data-nav-active]',
        dotAcross: '[data-dot-across]', vertical: '[data-vertical]', showCheck: '[data-show-check]', showCross: '[data-show-cross]', hideNumber: '[data-hide-number]', navArrowShown: '[data-nav-arrow-shown]', disabled: ':disabled',
    },
    // The percent ring: a filled ring the size of the icon, over its edge, that sweeps from the top to the percent (the canvas, Play and the export draw the same arc).
    parts: [
        { id: 'percentRing', kind: 'frame', parent: 'iconStack', shownWhen: { prop: 'showPercent', is: true }, tokens: { colour: 'ring-bg', disabledColour: 'ring-bg', size: 'indicatorSize' }, arc: { size: 32, start: -90, sweep: 100, ratio: 88, width: 0, sweepBy: 'percent' } },
    ],
    playOnly: [],
    display: {
        root: { gap: 'gap', paddingY: 'rootPadY', stroke: 'nav-line', strokeWidth: 'navLineWidth' },
        rail: { gap: 'textGap' },
        leadLine: { fill: 'lead-bg', height: 'tailThickness' },
        iconStack: { size: 'indicatorSize' },
        tailBelow: { fill: 'tail-bg', height: 'tailThickness' },
        percentRing: { size: 'indicatorSize' },
        navArrow: { fill: 'fgText', size: 'glyphSize' },
        indicator: { fill: 'ind-bg', stroke: 'ind-border', strokeWidth: 'borderWidth', radius: 'indicatorSize', size: 'indicatorSize' },
        number: { fill: 'ind-fg', typography: 'numberTypography' },
        check: { fill: 'ind-fg', size: 'glyphSize' },
        cross: { fill: 'ind-fg', size: 'glyphSize' },
        inlineDot: { fill: 'ind-bg', radius: 'indicatorSize', size: 'indicatorSize' },
        tailV: { fill: 'tail-bg', width: 'tailThickness' },
        textBox: { gap: 'textGap', paddingBottom: 'contentPad' },
        titleRow: { gap: 'titleGap', minHeight: 'titleRowMin' },
        title: { fill: 'fgTitle', typography: 'titleTypography' },
        subTitle: { fill: 'fgText', typography: 'descriptionTypography' },
        tail: { fill: 'tail-bg', height: 'tailThickness', minWidth: 'tailMin' },
        description: { fill: 'fgText', typography: 'descriptionTypography' },
    },
    events: [],
};
