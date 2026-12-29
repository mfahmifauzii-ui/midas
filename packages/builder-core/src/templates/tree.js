import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tree (Modula WDS tree): a column of Tree Node rows, one selected; four to start, the first selected, and the Plus row adds one. A node's Level indents it under the one above.
// A new node takes the Tree's Size (creation only).

/** @type {TemplateSchema} */
export const TREE = {
    id: 'antd-tree',
    treeData: { slot: 'items', level: 'level', parent: 'hasChildren' },
    name: 'Tree',
    element: { tag: 'ul', attrs: { role: 'tree' }, blockClickProps: [], blockNode: true },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // Checkable puts a Checkbox in every node (propagated to the nodes).
        checkable: { source: 'literal', type: 'boolean', default: false },
        // antd's multiple: a click selects a node beside the others, and a second click on it clears it.
        multiple: { source: 'literal', type: 'boolean', default: false },
        // antd's showIcon: an icon before every node's title (propagated to the nodes).
        showIcon: { source: 'literal', type: 'boolean', default: false },
        // antd's checkStrictly: off, a node's checkbox checks the nodes under it and a parent follows its children (Play, conduct.js); on, each checkbox is its own.
        // antd's showLine: a guide line before each nested node (propagated to the nodes).
        showLine: { source: 'literal', type: 'boolean', default: false },
        blockNode: { source: 'literal', type: 'boolean', default: true },
        directory: { source: 'literal', type: 'boolean', default: false },
        draggable: { source: 'literal', type: 'boolean', default: false },
        checkStrictly: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'checkable', is: true } },
    },
    slots: [
        { id: 'items', name: 'Node', description: 'The rows of the tree', holds: 'instance', accepts: ['antd-tree-node'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-tree-node', props: { label: 'Node' }, follow: { size: 'size' } }], start: 4, selected: 'selected', many: 'multiple', conduct: { unless: 'checkStrictly' }, dragBy: 'draggable', propagate: { blockNode: 'blockNode', directory: 'directory', checkable: 'checkable', showLine: 'showLine', showIcon: 'showIcon' } },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
