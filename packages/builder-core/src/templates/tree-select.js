import { SELECT } from './select.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// TreeSelect (antd TreeSelect): the Select's trigger and popup over a tree: the popup holds one flat list of Tree Node instances, each with its Level (indented under the one
// above, as the Tree's), four to start. A click on a node chooses it and writes its label into the trigger (one, or several joined in mode multiple, with chips); a node's
// chevron folds the nodes under it (Play). Search matches the node labels. treeCheckable puts a checkbox in every node that picks it (several, as mode multiple).
// The export also takes treeData (antd's nested { title, value, children }). Not built: loading children.

/** The Select's props without the tags mode (antd's TreeSelect has none). */
const props = Object.fromEntries(Object.entries(SELECT.props).filter(([name]) => !['tagging', 'tokenSeparators'].includes(name)));

/** @type {TemplateSchema} */
export const TREE_SELECT = {
    ...SELECT,
    id: 'antd-tree-select',
    name: 'TreeSelect',
    props: {
        ...props,
        mode: { ...SELECT.props.mode, options: ['single', 'multiple'] },
        // antd's treeCheckable: a checkbox in every node, which picks it; several can be picked, as in mode multiple.
        treeCheckable: { source: 'literal', type: 'boolean', default: false },
        checksPick: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'treeCheckable', is: true } } },
        multi: { ...SELECT.props.multi, derived: { when: { any: [{ prop: 'mode', is: 'multiple' }, { prop: 'treeCheckable', is: true }] } } },
        searchable: { ...SELECT.props.searchable, derived: { when: { prop: 'showSearch', is: true } } },
        maxCount: { ...SELECT.props.maxCount, visibleIf: { prop: 'mode', is: 'multiple' } },
        maxTagCount: { ...SELECT.props.maxTagCount, visibleIf: { prop: 'mode', is: 'multiple' } },
        maxTagTextLength: { ...SELECT.props.maxTagTextLength, visibleIf: { prop: 'mode', is: 'multiple' } },
    },
    slots: SELECT.slots.map(({ group, groupedBy, ...slot }) => (slot.id === 'options' ? {
        ...slot,
        name: 'Node',
        description: 'The nodes of the tree, in order; a node\'s Level puts it under the one above',
        accepts: ['antd-tree-node'],
        min: 1,
        start: 4,
        seed: [{ template: 'antd-tree-node', props: { label: 'Node' }, follow: { size: 'size' } }],
        selected: 'selected',
        propagate: { treeCheckable: 'checkable', checksPick: 'checkSelects' },
        // The export takes antd's treeData: each node at the Level of its depth, with its chevron when it has children.
        tree: { level: 'level', parent: 'hasChildren' },
    } : slot)),
    popups: SELECT.popups.map(({ tags, separators, ...popup }) => popup),
};
