import { SELECT } from './select.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Cascader (antd Cascader): the Select's trigger and popup, with the options of every level in one flat list of Cascader Option instances (each with its Level, 1 to 3). In Play the popup is a
// row of columns, one per level: the first level shows always, a choice shows its children in the next column, and a choice with no children closes the popup. The trigger's text is the chosen path
// joined by " / ", or a placeholder. On the canvas the list is one column in order and the active options are the path (the designer sets them). Not built: search, a data source, lazy
// loading, choosing a parent as a value, the export's columns.

/** @type {TemplateSchema} */
export const CASCADER = {
    ...SELECT,
    id: 'antd-cascader',
    name: 'Cascader',
    // Its own many: the chosen path, not antd's mode.
    props: Object.fromEntries(Object.entries(SELECT.props).filter(([name]) => name !== 'mode' && name !== 'multi')),
    anatomy: SELECT.anatomy.map(a => (a.id === 'triggerText' ? { ...a, defaultText: 'Select' } : a)),
    slots: SELECT.slots.map(slot => ({
        ...slot,
        description: 'The options of every level, in order',
        accepts: ['antd-cascader-option'],
        min: 1,
        start: 3,
        seed: [{ template: 'antd-cascader-option', props: { label: 'Option' }, follow: { size: 'size' } }],
        multiple: { separator: ' / ', empty: 'Select' },
        cascade: true,
    })),
    popups: SELECT.popups.map(popup => ({ ...popup, closeOnPick: false, columns: 3 })),
};
