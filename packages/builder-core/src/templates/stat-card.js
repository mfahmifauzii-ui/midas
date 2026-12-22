import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { presetRole } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Stat Card (Modula WDS StatCard, a P2 card of the charts group): a label over a value (with a text prefix and suffix), an optional icon in a toned box, the change under it (an arrow
// that follows its direction, the delta and a note: green when the change is good and red when it is bad, Inverse flips which direction is good), a description, and two slots the designer
// fills: a trend (seeded with a Chart: an area spline, no legend) and a footer. Size is the five Midas steps, Centred centres the content, Bordered draws the card's border. Tone colours the icon box.
// Not built: loading (a skeleton), the trend on the right and Modula's data props (the trend values); the delta's sign is typed, not parsed. Ant Design structure only.

/** The tones of the icon box: the presets Modula names. */
const TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const toneRoles = use => Object.fromEntries(TONES.map(t => [t, presetRole(t, use)]));

/** @type {TemplateSchema} */
export const STAT_CARD = {
    id: 'antd-stat-card',
    name: 'Stat Card',
    primarySlot: 'value',
    sampleProps: { label: 'Label', value: '1,284', delta: '12%', deltaLabel: 'vs last month', description: '' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'headRow', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'label', kind: 'text', parent: 'headRow', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'valueRow', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'prefix', kind: 'text', parent: 'valueRow', optional: true, managed: true, typography: 'affix', shownWhen: { prop: 'prefix', empty: false } },
        { id: 'value', kind: 'text', parent: 'valueRow', typography: 'value' },
        { id: 'suffix', kind: 'text', parent: 'valueRow', optional: true, managed: true, typography: 'affix', shownWhen: { prop: 'suffix', empty: false } },
        // The icon sits in a box of the tone's colours, after the label.
        { id: 'iconBox', kind: 'frame', parent: 'headRow', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'hasIcon', is: true } },
        { id: 'icon', kind: 'icon', parent: 'iconBox', optional: true, managed: true },
        // The change: the arrow of its direction, the delta, and its note.
        { id: 'deltaBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'delta', empty: false } },
        { id: 'deltaUpGlyph', kind: 'glyph', glyph: 'chevronUp', parent: 'deltaBox', optional: true, managed: true, shownWhen: { prop: 'deltaUp', is: true } },
        { id: 'deltaDownGlyph', kind: 'glyph', glyph: 'chevronDown', parent: 'deltaBox', optional: true, managed: true, shownWhen: { prop: 'deltaDown', is: true } },
        { id: 'delta', kind: 'text', parent: 'deltaBox', optional: true, managed: true, typography: 'delta', shownWhen: { prop: 'delta', empty: false } },
        { id: 'deltaLabel', kind: 'text', parent: 'deltaBox', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'deltaLabel', empty: false } },
        { id: 'description', kind: 'text', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'description', empty: false } },
        { id: 'trendBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop: 'withTrend', is: true } },
        { id: 'footerBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'withFooter', is: true } },
    ],
    icons: [{ show: 'hasIcon', slot: 'icon', component: 'icon', tokens: { colour: 'icon-fg', disabledColour: 'icon-fg', size: 'iconSize' } }],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 280,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        tone: { source: 'variable', collection: 'Tone', modes: TONES, defaultMode: 'primary' },
        label: { source: 'literal', type: 'string', default: 'Label', node: { key: 'label', field: 'text' } },
        value: { source: 'literal', type: 'string', default: '1,284', node: { key: 'value', field: 'text' } },
        prefix: { source: 'literal', type: 'string', default: '', node: { key: 'prefix', field: 'text' } },
        suffix: { source: 'literal', type: 'string', default: '', node: { key: 'suffix', field: 'text' } },
        delta: { source: 'literal', type: 'string', default: '12%', node: { key: 'delta', field: 'text' } },
        deltaDirection: { source: 'literal', type: 'enum', options: ['up', 'down', 'neutral'], default: 'up', visibleIf: { prop: 'delta', empty: false } },
        // Inverse: a fall is good (a churn rate), so down is green and up is red.
        deltaInverse: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'delta', empty: false } },
        deltaLabel: { source: 'literal', type: 'string', default: 'vs last month', node: { key: 'deltaLabel', field: 'text' }, visibleIf: { prop: 'delta', empty: false } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        withTrend: { source: 'literal', type: 'boolean', default: false },
        withFooter: { source: 'literal', type: 'boolean', default: false },
        // Centred writes the root's cross alignment: the content sits in the middle.
        centered: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'counterAlign', values: { true: 'center', false: 'start' } } },
        bordered: { source: 'literal', type: 'boolean', default: false },
        // Read from the direction and Inverse (never stored): the arrow shown, and whether the change is good or bad.
        deltaUp: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'deltaDirection', is: 'up' } } },
        deltaDown: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'deltaDirection', is: 'down' } } },
        deltaGood: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ all: [{ prop: 'deltaDirection', is: 'up' }, { prop: 'deltaInverse', is: false }] }, { all: [{ prop: 'deltaDirection', is: 'down' }, { prop: 'deltaInverse', is: true }] }] } } },
        deltaBad: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ all: [{ prop: 'deltaDirection', is: 'up' }, { prop: 'deltaInverse', is: true }] }, { all: [{ prop: 'deltaDirection', is: 'down' }, { prop: 'deltaInverse', is: false }] }] } } },
    },
    slots: [
        { id: 'trend', name: 'Trend', description: 'The trend: a chart goes here', holds: 'content', min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, parent: 'trendBox', seed: [{ template: 'antd-chart', props: { type: 'areaspline', legend: 'none', title: '' }, follow: { size: 'size' } }] },
        { id: 'footer', name: 'Footer', description: 'The footer of the card', holds: 'content', min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, parent: 'footerBox' },
    ],
    tokens: {
        fromSize: ['padding', 'gap', 'radius', 'borderWidth', 'borderWidthOn', 'labelTypography', 'valueTypography', 'affixTypography', 'deltaTypography', 'noteTypography', 'iconBoxSize', 'iconSize', 'glyphSize', 'bg', 'border', 'fg', 'fg-secondary', 'delta-fg', 'delta-fg-good', 'delta-fg-bad'],
        fromTone: ['icon-bg', 'icon-fg'],
    },
    tokenKinds: {
        padding: 'length', gap: 'length', radius: 'length', borderWidth: 'length', borderWidthOn: 'length', iconBoxSize: 'length', iconSize: 'length', glyphSize: 'length',
        labelTypography: 'typography', valueTypography: 'typography', affixTypography: 'typography', deltaTypography: 'typography', noteTypography: 'typography',
        bg: 'color', border: 'color', fg: 'color', 'fg-secondary': 'color', 'delta-fg': 'color', 'delta-fg-good': 'color', 'delta-fg-bad': 'color', 'icon-bg': 'color', 'icon-fg': 'color',
    },
    tokenRoles: {
        padding: spaceLadder([12, 16, 20, 24, 28]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: 'radius',
        borderWidth: 'border-width-none',
        borderWidthOn: 'border-width',
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        valueTypography: roleLadder(['heading-5', 'heading-4', 'heading-3', 'heading-2', 'heading-1']),
        affixTypography: roleLadder(['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-xl']),
        deltaTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong']),
        noteTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        iconBoxSize: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        glyphSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        bg: 'bg',
        border: 'border',
        fg: 'fg',
        'fg-secondary': 'fg-secondary',
        'delta-fg': 'fg-secondary',
        'delta-fg-good': 'success',
        'delta-fg-bad': 'error',
        'icon-bg': toneRoles('subtle'),
        'icon-fg': toneRoles('solid'),
    },
    persistentStates: {
        // Only say an attribute on the root: the arrow follows the direction.
        deltaUp: { prop: 'deltaUp', tokens: {}, marker: true },
        deltaDown: { prop: 'deltaDown', tokens: {}, marker: true },
        deltaGood: { prop: 'deltaGood', tokens: { 'delta-fg': 'delta-fg-good' } },
        deltaBad: { prop: 'deltaBad', tokens: { 'delta-fg': 'delta-fg-bad' } },
        bordered: { prop: 'bordered', tokens: { borderWidth: 'borderWidthOn' } },
    },
    previewStates: {},
    statePseudo: { deltaUp: '[data-delta-up]', deltaDown: '[data-delta-down]', deltaGood: '[data-delta-good]', deltaBad: '[data-delta-bad]', bordered: '[data-bordered]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        headRow: { gap: 'gap' },
        valueRow: { gap: 'gap' },
        iconBox: { fill: 'icon-bg', radius: 'radius', size: 'iconBoxSize' },
        icon: { size: 'iconSize' },
        deltaBox: { gap: 'gap' },
        deltaUpGlyph: { fill: 'delta-fg', size: 'glyphSize' },
        deltaDownGlyph: { fill: 'delta-fg', size: 'glyphSize' },
        label: { fill: 'fg-secondary', typography: 'labelTypography' },
        value: { fill: 'fg', typography: 'valueTypography' },
        prefix: { fill: 'fg', typography: 'affixTypography' },
        suffix: { fill: 'fg', typography: 'affixTypography' },
        delta: { fill: 'delta-fg', typography: 'deltaTypography' },
        deltaLabel: { fill: 'fg-secondary', typography: 'noteTypography' },
        description: { fill: 'fg-secondary', typography: 'noteTypography' },
    },
    events: [],
};
