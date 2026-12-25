import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Statistic (antd Statistic): a title over the value, with a prefix and a suffix beside it, each a text or an icon (antd's prefix and suffix nodes: "%", an arrow).
// The value is written as antd formats a number: grouped by threes with the Group separator, its decimals cut or padded to the Precision (none keeps them as typed) after
// the Decimal separator; a value that is not a number is shown as it is. Status colours the value and its prefix and suffix (antd's valueStyle in its demos: green for a
// rise, red for a fall). Loading shows a block in place of the value (antd's Skeleton). Size picks the text styles, the gap and the icon size. Put it in a Card's body for a
// stat card. Not built: a formatter function (the export takes `formatter`), Countdown and Timer.

const sideShown = (side, kind) => ({ all: [{ prop: `has${side}`, is: true }, { prop: `${side.toLowerCase()}Kind`, is: kind }] });
const ICON_TOKENS = { colour: 'valueFg', disabledColour: 'valueFg', size: 'iconSize' };

/** @type {TemplateSchema} */
export const STATISTIC = {
    id: 'antd-statistic',
    name: 'Statistic',
    primarySlot: 'value',
    sampleProps: { title: 'Active Users', value: '112893' },
    // A non-interactive block: no disabled state, so no disabled attribute, rule or guard.
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'title', kind: 'text', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        // The value row: the prefix, the value and the suffix on one line, on the value's baseline.
        { id: 'valueBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', hideWhen: 'loading' },
        { id: 'prefixText', kind: 'text', parent: 'valueBox', optional: true, managed: true, typography: 'affix', shownWhen: { all: [...sideShown('Prefix', 'text').all, { prop: 'prefixText', empty: false }] } },
        { id: 'prefixIcon', kind: 'icon', parent: 'valueBox', optional: true, managed: true },
        { id: 'value', kind: 'text', parent: 'valueBox', typography: 'value', text: { number: { value: 'value', precision: 'precision', group: 'groupSeparator', decimal: 'decimalSeparator' } } },
        { id: 'suffixText', kind: 'text', parent: 'valueBox', optional: true, managed: true, typography: 'affix', shownWhen: { all: [...sideShown('Suffix', 'text').all, { prop: 'suffixText', empty: false }] } },
        { id: 'suffixIcon', kind: 'icon', parent: 'valueBox', optional: true, managed: true },
        // antd's loading Statistic: a Skeleton block where the value is.
        { id: 'loadingBox', kind: 'frame', layout: 'none', managed: true, shownWhen: { prop: 'loading', is: true } },
    ],
    icons: [
        { show: 'hasPrefix', placement: 'prefixKind', slot: 'prefixIcon', component: 'prefixIconComponent', label: 'Prefix icon', tokens: ICON_TOKENS },
        { show: 'hasSuffix', placement: 'suffixKind', slot: 'suffixIcon', component: 'suffixIconComponent', label: 'Suffix icon', tokens: ICON_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // antd's value colour in its demos: default, a rise (green) or a fall (red).
        status: { source: 'variable', collection: 'Status', modes: ['default', 'success', 'error'], defaultMode: 'default' },
        title: { source: 'literal', type: 'string', default: 'Active Users', node: { key: 'title', field: 'text' } },
        value: { source: 'literal', type: 'string', default: '112893' },
        precision: { source: 'literal', type: 'number', default: null },
        groupSeparator: { source: 'literal', type: 'string', default: ',', group: 'format', label: 'Format' },
        decimalSeparator: { source: 'literal', type: 'string', default: '.', group: 'format', label: 'Format' },
        hasPrefix: { source: 'literal', type: 'boolean', default: false },
        prefixKind: { source: 'literal', type: 'enum', options: ['text', 'icon'], default: 'text', slots: { icon: 'prefixIcon' }, control: 'segmented', visibleIf: { prop: 'hasPrefix', is: true }, remembered: true },
        prefixText: { source: 'literal', type: 'string', default: '', node: { key: 'prefixText', field: 'text' }, visibleIf: sideShown('Prefix', 'text'), remembered: true },
        prefixIconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: sideShown('Prefix', 'icon'), remembered: true },
        hasSuffix: { source: 'literal', type: 'boolean', default: false },
        suffixKind: { source: 'literal', type: 'enum', options: ['text', 'icon'], default: 'text', slots: { icon: 'suffixIcon' }, control: 'segmented', visibleIf: { prop: 'hasSuffix', is: true }, remembered: true },
        suffixText: { source: 'literal', type: 'string', default: '', node: { key: 'suffixText', field: 'text' }, visibleIf: sideShown('Suffix', 'text'), remembered: true },
        suffixIconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: sideShown('Suffix', 'icon'), remembered: true },
        loading: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['iconSize', 'gap', 'affixGap', 'titleTypography', 'valueTypography', 'affixTypography', 'fg-secondary', 'loadingWidth', 'loadingHeight', 'loadingRadius', 'loadingBg'],
        fromStatus: ['valueFg'],
    },
    tokenKinds: {
        'fg-secondary': 'color', valueFg: 'color', loadingBg: 'color', gap: 'length', affixGap: 'length', iconSize: 'length', loadingWidth: 'length', loadingHeight: 'length', loadingRadius: 'length',
        titleTypography: 'typography', valueTypography: 'typography', affixTypography: 'typography',
    },
    tokenRoles: {
        'fg-secondary': 'fg-secondary',
        valueFg: { default: 'fg', success: presetRole('success', 'solid'), error: presetRole('danger', 'solid') },
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap']),
        affixGap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        // antd: a 14 px title, a 24 px value; the prefix and suffix one step under the value.
        titleTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        valueTypography: roleLadder(['heading-5', 'heading-4', 'heading-3', 'heading-2', 'heading-1']),
        affixTypography: roleLadder(['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-xl']),
        loadingWidth: spaceLadder([72, 96, 120, 120, 160]),
        loadingHeight: spaceLadder([20, 24, 32, 40, 48]),
        loadingRadius: roleLadder(['radius-xs', 'radius-sm', 'radius-sm', 'radius', 'radius']),
        loadingBg: 'bg-subtle',
    },
    // Only says an attribute on the root: the value row is hidden while it holds (hideWhen).
    persistentStates: { loading: { prop: 'loading', tokens: {}, marker: true } },
    previewStates: {},
    statePseudo: { loading: '[data-loading]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        valueBox: { gap: 'affixGap' },
        title: { fill: 'fg-secondary', typography: 'titleTypography' },
        value: { fill: 'valueFg', typography: 'valueTypography' },
        prefixText: { fill: 'valueFg', typography: 'affixTypography' },
        suffixText: { fill: 'valueFg', typography: 'affixTypography' },
        prefixIcon: { size: 'iconSize' },
        suffixIcon: { size: 'iconSize' },
        loadingBox: { fill: 'loadingBg', radius: 'loadingRadius', width: 'loadingWidth', height: 'loadingHeight' },
    },
    events: [],
};
