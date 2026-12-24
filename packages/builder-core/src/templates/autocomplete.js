import { inputFamily } from './input-family.js';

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
        anatomy: [{ id: 'optionsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true }],
        slots: [
            {
                id: 'options', name: 'Option', description: 'The suggestions of the list', holds: 'instance', accepts: ['antd-select-option'], onlyAccepts: true, min: 0, start: 3, showEmpty: true,
                layout: 'vertical', box: 'optionsBox', seed: [{ template: 'antd-select-option', props: { label: 'Option' }, follow: { size: 'size' } }], suggest: true,
            },
        ],
        display: { optionsBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius' } },
        popups: [{ slot: 'options', state: 'open', openOn: 'input', closeOnPick: true, matchTrigger: true, gap: 'gap' }],
    },
});
