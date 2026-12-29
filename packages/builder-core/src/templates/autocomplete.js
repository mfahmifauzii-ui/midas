import { INPUT_BASE } from './input-base.js';
import { inputFamily } from './input-family.js';
import { PANEL_KINDS, PANEL_ROLES, PANEL_TOKENS, panelDisplay } from './popup-panel.js';
import { roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Autocomplete (antd AutoComplete / Modula combobox): the Input family with a list of suggestions (Select Option instances) under the field. In Play typing opens the list and keeps the options
// whose label holds the typed text (case ignored); a pick writes the option's label into the field and closes the list; Escape and an outside click close it (`openOn: 'input'`, prototype/suggest.js).
// The list is a layer that starts hidden on the canvas. The export draws the field and its list closed: the suggestions are Play only. Not built: matching by a data source, a free-text
// option, highlighting the matched text.

/** @type {TemplateSchema} */
export const AUTOCOMPLETE = inputFamily({
    id: 'antd-autocomplete',
    name: 'Autocomplete',
    sampleProps: { placeholder: 'Type to search' },
    dropped: {},
    added: {
        element: { ...INPUT_BASE.element, textArea: true, optionGroups: true },
        anatomy: [{ id: 'optionsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true }],
        slots: [
            {
                id: 'options', name: 'Option', description: 'The suggestions of the list', holds: 'instance', accepts: ['antd-select-option'], onlyAccepts: true, min: 0, start: 3, showEmpty: true,
                layout: 'vertical', box: 'optionsBox', seed: [{ template: 'antd-select-option', props: { label: 'Option' }, follow: { size: 'size' } }], suggest: true,
            },
        ],
        // antd's dropdown: the elevated panel (no border), paddingXXS inside it; the field's variant does not reach it.
        tokens: { fromSize: [...PANEL_TOKENS, 'popupPadding'] },
        tokenKinds: { ...PANEL_KINDS, popupPadding: 'length' },
        tokenRoles: { ...PANEL_ROLES, popupPadding: roleLadder(['space-2', 'space-4', 'space-4', 'space-4', 'space-4']) },
        display: { optionsBox: panelDisplay('popupPadding') },
        popups: [{ slot: 'options', state: 'open', openOn: 'input', closeOnPick: true, matchTrigger: true, gap: 'gap' }],
    },
});
