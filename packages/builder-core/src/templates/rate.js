import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rate (antd Rate): a row of Rate Stars, Count of them (a count box: no Plus), the first Value filled. Allow half (antd's allowHalf) lets the value end in the middle of a
// star (2.5 half fills the third): the star fills its first half. Character is antd's: an icon (the star, or the icon chosen) or a text, passed to every star. Tooltips are
// antd's, one per star, separated by commas: a star shows its own above itself while the pointer is over it. Size sets the stars' size and the gap between them; the
// stars take their Size from the Rate's. Play draws the value, a pointer over a star previews it, and a click on a star sets it (on its left half, a half star while Allow
// half is on; with Allow clear, a click that gives the value again clears it) unless Disabled is on (fill-play.js); the export draws the value. Keyboard is antd's: the
// stars take the focus and the arrows move the value a star (a half with Allow half) up or down, in Play and in the export (which calls `onChange`).

/** @type {TemplateSchema} */
export const RATE = {
    id: 'antd-rate',
    name: 'Rate',
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'img' }, blockClickProps: [] },
    anatomy: [
        { id: 'starsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        value: { source: 'literal', type: 'number', decimal: true, default: 3 },
        count: { source: 'literal', type: 'number', default: 5 },
        allowHalf: { source: 'literal', type: 'boolean', default: false },
        // antd's character: the star (or the icon chosen), or a text such as a letter.
        characterKind: { source: 'literal', type: 'enum', options: ['icon', 'text'], labels: { icon: 'Icon', text: 'Text' }, default: 'icon', control: 'segmented' },
        characterIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'characterKind', is: 'icon' } },
        character: { source: 'literal', type: 'string', default: 'A', visibleIf: { prop: 'characterKind', is: 'text' } },
        // antd's tooltips: one per star, separated by commas.
        tooltips: { source: 'literal', type: 'string', default: '' },
        // Allow clear (antd, on by default): a click on the last filled star clears the value.
        allowClear: { source: 'literal', type: 'boolean', default: true },
        // antd's keyboard (on by default): the stars take the focus, the arrows move the value.
        keyboard: { source: 'literal', type: 'boolean', default: true },
        // Disabled (antd): the stars show the value and take no click (a read-only rate).
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'stars', name: 'Star', description: 'The stars of the row', holds: 'instance', accepts: ['antd-rate-star'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'starsBox', seed: [{ template: 'antd-rate-star', follow: { size: 'size' } }], count: 'count',
            // The first `value` stars are filled.
            fillBy: { value: 'value', prop: 'filled', readOnly: 'disabled', clear: 'allowClear', keyboard: 'keyboard', count: 'count' },
            halfBy: { value: 'value', when: 'allowHalf', prop: 'half' },
            listBy: { value: 'tooltips', prop: 'tooltip' },
            propagate: { characterKind: { prop: 'textCharacter', is: 'text' }, character: 'character', characterIcon: 'icon' },
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: 'gap' },
    previewStates: {},
    // The root says it is disabled, so its stars do not grow under the pointer.
    persistentStates: { disabled: { prop: 'disabled', tokens: {}, marker: true } },
    statePseudo: { disabled: '[data-disabled]' },
    parts: [],
    playOnly: [],
    display: { starsBox: { gap: 'gap' } },
    events: [],
};
