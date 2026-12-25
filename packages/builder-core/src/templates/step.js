import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Step (an item of antd's Steps): the icon (the step's number; a check once it finishes, a cross on an error; a dot with the Steps' Progress dot), the title with its sub
// title beside it and the description under them, and the tail to the next step: after the title across, under the icon down. Status is antd's wait, process, finish or
// error, written by the Steps by place: process is the primary icon, finish the primary check on its subtle fill with a primary tail behind it, error the red cross with a
// red title, wait the quiet icon and title. The number is written by the Steps from its place and Initial. The last step draws no tail and hugs; every other step shares
// the row. Disabled mutes it. Size is the five Midas steps (antd's small and default are sm and md).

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
        { id: 'rail', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fillV: true, hideWhen: 'dotAcross' },
        { id: 'indicator', kind: 'frame', parent: 'rail', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'number', kind: 'text', parent: 'indicator', optional: true, managed: true, typography: 'number', shownWhen: { prop: 'showNumber', is: true } },
        { id: 'check', kind: 'glyph', glyph: 'checkmark', parent: 'indicator', optional: true, managed: true, shownWhen: glyphWhen('showCheck') },
        { id: 'cross', kind: 'glyph', glyph: 'cross', parent: 'indicator', optional: true, managed: true, shownWhen: glyphWhen('showCross') },
        { id: 'tailV', kind: 'frame', parent: 'rail', layout: 'none', fillV: true, managed: true, shownWhen: { prop: 'tailDown', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // The title row is as tall as the icon, so the title and the tail across sit on its middle.
        { id: 'titleRow', kind: 'frame', parent: 'textBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // A dot across sits in the title row, on the title's middle (the rail is not drawn then).
        { id: 'inlineDot', kind: 'frame', parent: 'titleRow', layout: 'none', managed: true, shownWhen: { prop: 'dotAcross', is: true } },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleRow', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'subTitle', name: 'Sub title', kind: 'text', parent: 'titleRow', optional: true, managed: true, typography: 'description', shownWhen: { prop: 'subTitle', empty: false } },
        { id: 'tail', kind: 'frame', parent: 'titleRow', layout: 'none', fill: true, managed: true, shownWhen: { prop: 'tailAcross', is: true } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The colours of a step are the Color collection's one mode and the states below; a single mode keeps every colour token in the collection its states swap.
        color: { source: 'variable', collection: 'Color', modes: ['default'], defaultMode: 'default' },
        status: { source: 'literal', type: 'enum', options: ['wait', 'process', 'finish', 'error'], labels: { wait: 'Wait', process: 'Process', finish: 'Finish', error: 'Error' }, default: 'wait' },
        number: { source: 'literal', type: 'string', default: '1', node: { key: 'number', field: 'text' } },
        title: { source: 'literal', type: 'string', default: 'Step title', node: { key: 'title', field: 'text' } },
        subTitle: { source: 'literal', type: 'string', default: '', node: { key: 'subTitle', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Set by the Steps: its direction (vertical), its Progress dot (dot), and the last step by place (last; in the export, by the host).
        vertical: { source: 'literal', type: 'boolean', default: false },
        dot: { source: 'literal', type: 'boolean', default: false },
        last: { source: 'literal', type: 'boolean', default: false },
        isProcess: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'process' } } },
        isFinish: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'finish' } } },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'error' } } },
        isWait: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'status', is: 'wait' } } },
        showNumber: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'dot', is: false }, { any: [{ prop: 'status', is: 'wait' }, { prop: 'status', is: 'process' }] }] } } },
        showCheck: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dot', is: false }, { prop: 'status', is: 'finish' }] } } },
        showCross: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dot', is: false }, { prop: 'status', is: 'error' }] } } },
        dotAcross: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dot', is: true }, { prop: 'vertical', is: false }] } } },
        dotActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dot', is: true }, { any: [{ prop: 'status', is: 'process' }, { prop: 'status', is: 'finish' }] }] } } },
        dotError: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'dot', is: true }, { prop: 'status', is: 'error' }] } } },
        tailAcross: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'last', is: false }, { prop: 'vertical', is: false }] } } },
        tailDown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'last', is: false }, { prop: 'vertical', is: true }] } } },
        // A step that is not the last shares the row; the last one hugs. Down the column every step takes its width.
        hugs: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'last', is: true }, { prop: 'vertical', is: false }] } }, node: { key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fill' } } },
    },
    tokens: {
        fromSize: ['indicatorSize', 'dotSize', 'glyphSize', 'gap', 'titleGap', 'textGap', 'tailMin', 'tailThickness', 'contentPad', 'padNone', 'numberTypography', 'titleTypography', 'descriptionTypography', 'borderWidth', 'borderNone'],
        fromColor: ['ind-bg', 'ind-bg-process', 'ind-bg-finish', 'ind-bg-error', 'ind-bg-dot', 'ind-border', 'ind-border-error', 'ind-fg', 'ind-fg-process', 'ind-fg-finish', 'ind-fg-error', 'tail-bg', 'tail-bg-finish', 'fgTitle', 'fgTitleWait', 'fgTitleError', 'fgText', 'fg-disabled'],
    },
    tokenKinds: {
        indicatorSize: 'length', dotSize: 'length', glyphSize: 'length', gap: 'length', titleGap: 'length', textGap: 'length', tailMin: 'length', tailThickness: 'length', contentPad: 'length', padNone: 'length', borderWidth: 'length', borderNone: 'length',
        numberTypography: 'typography', titleTypography: 'typography', descriptionTypography: 'typography',
        'ind-bg': 'color', 'ind-bg-process': 'color', 'ind-bg-finish': 'color', 'ind-bg-error': 'color', 'ind-bg-dot': 'color', 'ind-border': 'color', 'ind-border-error': 'color',
        'ind-fg': 'color', 'ind-fg-process': 'color', 'ind-fg-finish': 'color', 'ind-fg-error': 'color', 'tail-bg': 'color', 'tail-bg-finish': 'color',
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
        borderWidth: 'border-width',
        borderNone: 'border-width-none',
        numberTypography: roleLadder(['text-xs', 'text-xs', 'text-base', 'text-lg', 'text-xl']),
        titleTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        descriptionTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-lg']),
        'ind-bg': 'bg-subtle', 'ind-bg-process': 'brand', 'ind-bg-finish': 'preset-primary-subtle', 'ind-bg-error': 'bg', 'ind-bg-dot': 'border',
        'ind-border': 'transparent', 'ind-border-error': 'preset-danger-solid',
        'ind-fg': 'fg-secondary', 'ind-fg-process': 'bg', 'ind-fg-finish': 'brand', 'ind-fg-error': 'preset-danger-solid',
        'tail-bg': 'border-secondary', 'tail-bg-finish': 'brand',
        fgTitle: 'fg', fgTitleWait: 'fg-secondary', fgTitleError: 'preset-danger-solid', fgText: 'fg-secondary', 'fg-disabled': 'fg-disabled',
    },
    // The status swaps the icon's fill, border and mark, the title's colour and a finished step's tail; a dot is the small solid icon; disabled is declared last, so it wins.
    persistentStates: {
        // A waiting step's title is quiet; declared first, so an error (which never holds with it) writes the title after it.
        isWait: { prop: 'isWait', tokens: { fgTitle: 'fgTitleWait' }, marker: true },
        isProcess: { prop: 'isProcess', tokens: { 'ind-bg': 'ind-bg-process', 'ind-fg': 'ind-fg-process' }, marker: true },
        isFinish: { prop: 'isFinish', tokens: { 'ind-bg': 'ind-bg-finish', 'ind-fg': 'ind-fg-finish', 'tail-bg': 'tail-bg-finish' }, marker: true },
        isError: { prop: 'isError', tokens: { 'ind-bg': 'ind-bg-error', 'ind-border': 'ind-border-error', 'ind-fg': 'ind-fg-error', fgTitle: 'fgTitleError', fgText: 'fgTitleError' }, marker: true },
        dot: { prop: 'dot', tokens: { indicatorSize: 'dotSize', 'ind-bg': 'ind-bg-dot', 'ind-border': 'ind-bg-dot' }, marker: true },
        // A dot is the primary colour once the step is reached, red on an error: declared after the dot, which takes the quiet colour.
        dotActive: { prop: 'dotActive', tokens: { 'ind-bg': 'ind-bg-process', 'ind-border': 'ind-bg-process' }, marker: true },
        dotError: { prop: 'dotError', tokens: { 'ind-bg': 'ind-border-error', 'ind-border': 'ind-border-error' }, marker: true },
        dotAcross: { prop: 'dotAcross', tokens: {}, marker: true },
        vertical: { prop: 'vertical', tokens: {}, marker: true },
        showCheck: { prop: 'showCheck', tokens: {}, marker: true },
        showCross: { prop: 'showCross', tokens: {}, marker: true },
        disabled: { prop: 'disabled', tokens: { fgTitle: 'fg-disabled', fgText: 'fg-disabled', 'ind-fg': 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { isProcess: '[data-is-process]', isFinish: '[data-is-finish]', isError: '[data-is-error]', isWait: '[data-is-wait]', dot: '[data-dot]', dotActive: '[data-dot-active]', dotError: '[data-dot-error]', dotAcross: '[data-dot-across]', vertical: '[data-vertical]', showCheck: '[data-show-check]', showCross: '[data-show-cross]', disabled: ':disabled' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        rail: { gap: 'textGap' },
        indicator: { fill: 'ind-bg', stroke: 'ind-border', strokeWidth: 'borderWidth', radius: 'indicatorSize', size: 'indicatorSize' },
        number: { fill: 'ind-fg', typography: 'numberTypography' },
        check: { fill: 'ind-fg', size: 'glyphSize' },
        cross: { fill: 'ind-fg', size: 'glyphSize' },
        inlineDot: { fill: 'ind-bg', radius: 'indicatorSize', size: 'indicatorSize' },
        tailV: { fill: 'tail-bg', width: 'tailThickness' },
        textBox: { gap: 'textGap', paddingBottom: 'contentPad' },
        titleRow: { gap: 'titleGap', minHeight: 'indicatorSize' },
        title: { fill: 'fgTitle', typography: 'titleTypography' },
        subTitle: { fill: 'fgText', typography: 'descriptionTypography' },
        tail: { fill: 'tail-bg', height: 'tailThickness', minWidth: 'tailMin' },
        description: { fill: 'fgText', typography: 'descriptionTypography' },
    },
    events: [],
};
