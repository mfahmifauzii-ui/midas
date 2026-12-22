import { INPUT_BASE as INPUT } from './input-base.js';
import { inputFamily, CLEAR, COUNT } from './input-family.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// ChipInput (WDS ChipInput, structure from Modula): the Input's field with the chips (Tag instances, each closable) before the text. It keeps the Input's Variant, Status,
// Size, states, prefix and suffix and managed text; the clear icon and the counter are out of scope. The chips are a box slot of Tags only, two to start, and follow the field's
// Size. In Play, Enter or a comma turns the typed word into a chip (a copy of a chip the box holds), Backspace in an empty field removes the last,
// Max chips (0 = no limit) and Allow duplicates apply. Not built: pasting several chips and the single scrolling row; the canvas and the export do not add chips.

/** @type {TemplateSchema} */
export const CHIP_INPUT = inputFamily({
    id: 'antd-chip-input',
    name: 'ChipInput',
    sampleProps: { placeholder: 'Add a tag' },
    dropped: {
        anatomy: [...CLEAR.anatomy, ...COUNT.anatomy],
        icons: CLEAR.icons,
        props: [...CLEAR.props, ...COUNT.props, 'maxLength', 'minLength'],
        tokens: [...CLEAR.tokens.filter(t => t !== 'clearIconSize'), ...COUNT.tokens],
        playOnly: CLEAR.playOnly,
    },
    added: {
        // The chips sit between the prefix and the text.
        anatomy: [{ id: 'chipsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' }],
        anatomyBefore: { chipsBox: 'value' },
        slots: [
            {
                id: 'chips', name: 'Chip', description: 'The chips of the field', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, showEmpty: false, layout: 'horizontal', box: 'chipsBox',
                seed: [{ template: 'antd-tag', props: { label: 'Tag', closable: true }, modes: { color: 'neutral' }, follow: { size: 'size' } }], start: 2,
                // Play turns a typed word into a chip (Enter or a comma) and Backspace in an empty field removes the last one (prototype/chips.js).
                chips: { max: 'maxChips', duplicates: 'allowDuplicates' },
            },
        ],
        props: {
            // 0 is no limit.
            maxChips: { source: 'literal', type: 'number', default: 0 },
            allowDuplicates: { source: 'literal', type: 'boolean', default: false },
        },
        display: { chipsBox: { gap: 'gap' } },
        // The counter and the length limits are out of scope with the counter.
        control: Object.fromEntries(Object.entries(INPUT.control).filter(([k]) => !['count', 'maxlength', 'minlength'].includes(k))),
    },
});
