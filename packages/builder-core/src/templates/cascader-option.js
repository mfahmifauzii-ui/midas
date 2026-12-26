import { SELECT_OPTION } from './select-option.js';
import { roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Cascader Option (one option of a Cascader's list): the Select Option's row with a Level (1 to 3, a number). The list is flat, in order: an option's children are the options after it with a deeper
// level, down to the next option of its own level or higher. In Play the Cascader draws one column per level and shows the children of the chosen option (prototype/cascade.js); on the canvas
// the list is one column in order, the active options being the chosen path. The toggle is not exclusive: the Cascader keeps one active option per parent. A multiple Cascader (antd's multiple)
// passes `checkable`: a label-less Checkbox before the label, which is the option's pick (a click on the label still opens its children).

/** @type {TemplateSchema} */
export const CASCADER_OPTION = {
    ...SELECT_OPTION,
    id: 'antd-cascader-option',
    name: 'Cascader Option',
    anatomy: [
        { id: 'checkBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'checkable', is: true } },
        ...SELECT_OPTION.anatomy,
    ],
    slots: [
        { id: 'check', name: 'Checkbox', description: 'The checkbox of a multiple Cascader', holds: 'instance', accepts: ['checkbox'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'checkBox', seed: [{ template: 'checkbox', props: { hasLabel: false }, follow: { size: 'size' } }] },
    ],
    props: {
        ...SELECT_OPTION.props,
        // The depth of the option: Play writes it as `data-level`.
        level: { source: 'literal', type: 'number', default: 1, dataAttr: true },
        // Set by a multiple Cascader (propagate): a Checkbox before the label.
        checkable: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: [...SELECT_OPTION.tokens.fromSize, 'gap'] },
    tokenKinds: { ...SELECT_OPTION.tokenKinds, gap: 'length' },
    tokenRoles: { ...SELECT_OPTION.tokenRoles, gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']) },
    display: { ...SELECT_OPTION.display, root: { ...SELECT_OPTION.display.root, gap: 'gap' } },
    toggle: { prop: 'active', aria: 'selected' },
};
