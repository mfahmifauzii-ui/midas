import { SELECT_OPTION } from './select-option.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Cascader Option (one option of a Cascader's list): the Select Option's row with a Level (1 to 3, a number). The list is flat, in order: an option's children are the options after it with a deeper
// level, down to the next option of its own level or higher. In Play the Cascader draws one column per level and shows the children of the chosen option (prototype/cascade.js); on the canvas
// the list is one column in order, the active options being the chosen path. The toggle is not exclusive: the Cascader keeps one active option per parent.

/** @type {TemplateSchema} */
export const CASCADER_OPTION = {
    ...SELECT_OPTION,
    id: 'antd-cascader-option',
    name: 'Cascader Option',
    props: {
        ...SELECT_OPTION.props,
        // The depth of the option: Play writes it as `data-level`.
        level: { source: 'literal', type: 'number', default: 1, dataAttr: true },
    },
    toggle: { prop: 'active', aria: 'selected' },
};
