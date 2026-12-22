import { SELECT } from './select.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Multi Select (antd Select with mode multiple): the Select's trigger and popup, but any number of options are active. The trigger's text is their labels joined by a comma (the
// slot's `multiple`), or a placeholder while none is; a pick leaves the list open (it closes on an outside click or Escape). The options are Multi Select Option instances.
// Chips in the trigger are not built: the trigger shows text.

/** @type {TemplateSchema} */
export const MULTI_SELECT = {
    ...SELECT,
    id: 'antd-multi-select',
    name: 'Multi Select',
    anatomy: SELECT.anatomy.map(a => (a.id === 'triggerText' ? { ...a, defaultText: 'Select options' } : a)),
    slots: SELECT.slots.map(slot => ({
        ...slot,
        description: 'The options of the list, any number selected',
        accepts: ['antd-multi-select-option'],
        seed: [{ template: 'antd-multi-select-option', props: { label: 'Option' }, follow: { size: 'size' } }],
        multiple: { separator: ', ', empty: 'Select options' },
    })),
    popups: SELECT.popups.map(popup => ({ ...popup, closeOnPick: false })),
};
