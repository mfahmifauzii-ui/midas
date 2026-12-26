import { SELECT } from './select.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Cascader (antd Cascader): the Select's trigger and popup, with the options of every level in one flat list of Cascader Option instances (each with its Level, 1 to 3). In Play the popup is a
// row of columns, one per level: the first level shows always, a choice shows its children in the next column, and a choice with no children closes the popup. The trigger's text is the chosen path
// joined by " / ", or a placeholder. On the canvas the list is one column in order and the active options are the path (the designer sets them). changeOnSelect (antd's) lets a parent be the value; showSearch finds whole paths; multiple checks options (Play). Not built: showCheckedStrategy SHOW_CHILD,
// a data source, lazy loading, the export's columns.

/** @type {TemplateSchema} */
export const CASCADER = {
    ...SELECT,
    id: 'antd-cascader',
    name: 'Cascader',
    // Its own many: the chosen path, not antd's mode.
    props: {
        ...Object.fromEntries(Object.entries(SELECT.props).filter(([name]) => !['mode', 'multi', 'chipped', 'searchable', 'tagging', 'maxCount', 'maxTagCount', 'maxTagTextLength', 'tokenSeparators'].includes(name))),
        // antd's changeOnSelect: each choice, a parent too, is the value; off, only a choice with no children is.
        changeOnSelect: { source: 'literal', type: 'boolean', default: false },
        // antd's multiple: every option holds a checkbox, which is its pick; a parent's checks the options under it and follows them (Play, conduct.js), and the trigger lists what is checked.
        multiple: { source: 'literal', type: 'boolean', default: false },
        single: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'multiple', is: false } } },
        // antd's showSearch: the field finds whole paths (Play, cascade.js cascadeSearch).
        searchable: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'showSearch', is: true } } },
    },
    anatomy: SELECT.anatomy.filter(a => a.id !== 'chipsBox').map(a => (a.id === 'triggerText' ? { ...a, defaultText: 'Select', hideWhen: undefined } : a)).map(a => JSON.parse(JSON.stringify(a))),
    persistentStates: Object.fromEntries(Object.entries(SELECT.persistentStates).filter(([name]) => name !== 'multi')),
    statePseudo: Object.fromEntries(Object.entries(SELECT.statePseudo).filter(([name]) => name !== 'multi' && name !== 'chipped')),
    display: Object.fromEntries(Object.entries(SELECT.display).filter(([name]) => name !== 'chipsBox')),
    slots: SELECT.slots.filter(slot => slot.chipsOf === undefined).map(slot => ({
        ...slot,
        description: 'The options of every level, in order',
        accepts: ['antd-cascader-option'],
        min: 1,
        start: 3,
        seed: [{ template: 'antd-cascader-option', props: { label: 'Option' }, follow: { size: 'size' } }],
        multiple: { separator: ' / ', empty: 'Select' },
        cascade: true,
        changeOnSelect: 'changeOnSelect',
        conduct: { unless: 'single' },
        propagate: { multiple: 'checkable' },
    })),
    popups: SELECT.popups.map(({ tags, separators, maxCount, ...popup }) => ({ ...popup, closeOnPick: false, columns: 3 })),
};
