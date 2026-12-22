import { SELECT_OPTION } from './select-option.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Multi Select Option (one option of a Multi Select's list): the Select Option's row, but its toggle is not exclusive and a second click clears it, so any number of options in a list are active.

/** @type {TemplateSchema} */
export const MULTI_SELECT_OPTION = {
    ...SELECT_OPTION,
    id: 'antd-multi-select-option',
    name: 'Multi Select Option',
    toggle: { prop: 'active', aria: 'selected' },
};
