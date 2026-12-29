import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tree Node (Modula WDS tree): one row of a flat tree, a chevron (while it has children) and a label. Level (l1 to l4) indents the row. Selected is exclusive in its box
// (a click in Play, or the Behavior tab's Selected). Size is the five Midas steps. Folding is the Tree's Expanded state (a click on the chevron); a node's descendants are the rows under it. Ant Design structure only.

const LEVELS = ['l1', 'l2', 'l3', 'l4'];

/** @type {TemplateSchema} */
export const TREE_NODE = {
    id: 'antd-tree-node',
    name: 'Tree Node',
    primarySlot: 'label',
    sampleProps: { label: 'Node' },
    element: { tag: 'li', attrs: { role: 'treeitem' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // antd's showLine: a guide line down the row before the chevron (clear at l1), as tall as the row: while it shows, the row has no padding up and down and is its row height instead.
        { id: 'guide', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, fillV: true, clip: true, shownWhen: { prop: 'showLine', is: true } },
        // A line per level above (antd's ancestor lines): the guide is as wide as the levels above and clips the rest.
        ...[1, 2, 3].map(k => ({ id: `rail${k}`, kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', parent: 'guide', fillV: true, strokeSides: 'left', managed: true, shownWhen: { prop: 'showLine', is: true } })),
        { id: 'chevron', kind: 'glyph', glyph: 'chevronDown', optional: true, managed: true, shownWhen: { prop: 'hasChildren', is: true } },
        // The checkbox's box, between the chevron and the label (antd's switcher, checkbox, title), there while Checkable is on.
        { id: 'checkBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'checkable', is: true } },
        // antd's showIcon: the node's icon, before its title.
        // The title (its icons and label): what takes the selected fill when the row is not a block node (antd's default).
        { id: 'titleBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'nodeIcon', kind: 'icon', parent: 'titleBox', optional: true, managed: true },
        { id: 'dirIcon', kind: 'icon', parent: 'titleBox', optional: true, managed: true },
        { id: 'label', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [
        { show: 'showIcon', slot: 'nodeIcon', component: 'nodeIcon', role: 'default', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'chevronSize' } },
        { show: 'directory', slot: 'dirIcon', component: 'dirIcon', role: { prop: 'hasChildren', map: { true: 'folder', false: 'fileDoc' } }, tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'chevronSize' } },
    ],
    slots: [
        // The node's checkbox (Tree Checkable): a label-less Checkbox in its box between the chevron and the label, put in by the sync while the prop holds. In a Tree it is its own
        // state (checking it does not select the row); in a TreeSelect with treeCheckable it is the node's pick (`link`).
        { id: 'check', name: 'Checkbox', description: 'The checkbox of a checkable tree', holds: 'instance', accepts: ['checkbox'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'checkBox', seed: [{ template: 'checkbox', props: { hasLabel: false }, follow: { size: 'size' } }] },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        level: { source: 'variable', collection: 'Level', modes: LEVELS, defaultMode: 'l1' },
        label: { source: 'literal', type: 'string', default: 'Node', node: { key: 'label', field: 'text' } },
        hasChildren: { source: 'literal', type: 'boolean', default: false },
        // Set by the Tree (propagate): a Checkbox before the label.
        checkable: { source: 'literal', type: 'boolean', default: false },
        // Set by the Tree (propagate): the guide line.
        showLine: { source: 'literal', type: 'boolean', default: false },
        selected: { source: 'literal', type: 'boolean', default: false },
        // Set by the Tree (propagate): the node's icon.
        showIcon: { source: 'literal', type: 'boolean', default: false },
        nodeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'showIcon', is: true }, remembered: true },
        // Set by a TreeSelect with treeCheckable (propagate): the checkbox is the node's pick, so checking it selects the node and a click on the node checks it (Play, link.js).
        directory: { source: 'literal', type: 'boolean', default: false },
        dirIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'directory', is: true }, remembered: true },
        blockNode: { source: 'literal', type: 'boolean', default: true },
        titleSelected: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'selected', is: true }, { prop: 'blockNode', is: false }] } } },
        dirSelected: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'selected', is: true }, { prop: 'directory', is: true }] } } },
        checkSelects: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['textTypography', 'paddingX', 'paddingY', 'paddingYLine', 'rowMin', 'rowHeight', 'lineWidth', 'lineColor', 'railWidth', 'gap', 'radius', 'chevronSize', 'bg', 'bg-selected', 'bg-hover', 'fg', 'fg-selected', 'titleBg', 'bg-directory', 'fg-directory', 'bg-clear', 'fg-disabled'],
        fromLevel: ['indent', 'guideWidth', 'indentLine'],
    },
    tokenKinds: {
        textTypography: 'typography', paddingX: 'length', paddingY: 'length', paddingYLine: 'length', rowMin: 'length', rowHeight: 'length', lineWidth: 'length', guideWidth: 'length', railWidth: 'length', lineColor: 'color', indentLine: 'length', titleBg: 'color', gap: 'length', radius: 'length', chevronSize: 'length', indent: 'length',
        bg: 'color', 'bg-selected': 'color', 'bg-hover': 'color', 'bg-directory': 'color', 'fg-directory': 'color', 'bg-clear': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        textTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        paddingX: spaceLadder([4, 6, 8, 10, 12]),
        paddingY: spaceLadder([2, 4, 4, 6, 8]),
        // With the guide line: no padding up and down, the row is antd's title height (24 at md), so the lines of the rows meet.
        paddingYLine: 'space-0',
        rowMin: 'space-0',
        rowHeight: spaceLadder([20, 24, 24, 28, 32]),
        lineWidth: 'border-width',
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        chevronSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        indent: { l1: 'space-8', l2: 'space-24', l3: 'space-40', l4: 'space-56', default: 'space-8' },
        // A root node has no parent to draw a line to.
        guideWidth: { l1: 'space-0', l2: 'space-16', l3: 'space-32', l4: 'space-48', default: 'space-0' },
        railWidth: 'space-16',
        lineColor: 'border',
        indentLine: 'space-12',
        titleBg: 'transparent',
        'bg-clear': 'transparent',
        'bg-directory': 'brand',
        'fg-directory': 'solid-text',
        bg: 'transparent',
        'bg-selected': 'brand-bg',
        'bg-hover': 'fill-tertiary',
        fg: 'fg',
        'fg-selected': 'fg',
        'fg-disabled': 'fg-disabled',
    },
    // Disabled is declared last, so it wins over selected.
    persistentStates: {
        hasChildren: { prop: 'hasChildren', tokens: {}, marker: true },
        checkSelects: { prop: 'checkSelects', tokens: {}, marker: true },
        showLine: { prop: 'showLine', tokens: { paddingY: 'paddingYLine', rowMin: 'rowHeight', indent: 'indentLine' }, marker: true },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        // Declared after Selected, so they rewrite its fill: the title alone, or a directory's solid row.
        titleSelected: { prop: 'titleSelected', tokens: { bg: 'bg-clear', titleBg: 'bg-selected' } },
        dirSelected: { prop: 'dirSelected', tokens: { bg: 'bg-directory', fg: 'fg-directory' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { titleSelected: '[data-title-selected]', dirSelected: '[data-dir-selected]', hasChildren: '[data-has-children]', showLine: '[data-show-line]', checkSelects: '[data-check-selects]', selected: '[data-selected]', disabled: ':disabled', hover: ':hover' },
    // Folding: the chevron's press flips the local state `collapsed`; Play hides the rows under a folded row by their depth (the Level mode, prototype/fold.js).
    fold: { level: 'level' },
    // Controlled: a TreeSelect's export keeps which nodes are open (antd's treeExpandedKeys), so it can load a node's children when it opens.
    press: [{ slot: 'chevron', toggleState: 'collapsed', controlled: true }],
    toggle: { prop: 'selected', once: true, exclusive: true },
    link: { prop: 'selected', within: 'checkSelects', when: 'checkSelects' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingStart: 'indent', paddingY: 'paddingY', minHeight: 'rowMin', gap: 'gap' },
        guide: { width: 'guideWidth' },
        ...Object.fromEntries([1, 2, 3].map(k => [`rail${k}`, { width: 'railWidth', stroke: 'lineColor', strokeWidth: 'lineWidth' }])),
        titleBox: { fill: 'titleBg', radius: 'radius', gap: 'gap' },
        chevron: { fill: 'fg', size: 'chevronSize' },
        nodeIcon: { size: 'chevronSize' },
        dirIcon: { size: 'chevronSize' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
