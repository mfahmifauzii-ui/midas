import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Radio Group (antd Radio.Group): a row or a column of Radio instances. The group has no look of its own: its root holds one frame (the options) that
// lays the Radio instances out, and the Direction prop writes that frame's layout (horizontal, the antd default, or vertical). Size is the one variable
// dimension: it sets the gap between the options; the Radios follow their own Size. The options are instances, so the selection is
// each Radio is exclusive in the options frame: picking one in Play or on the canvas clears the others. The export takes `options`, `value`, `defaultValue` and `onChange`, or Radios as children.
// optionType button (antd Radio.Button): the radios are drawn as buttons joined into one bar (they overlap by a border width, the meeting corners square: `joint`);
// buttonStyle solid fills the checked one; block fills the row, each radio an equal share.

/** @type {TemplateSchema} */
export const RADIO_GROUP = {
    id: 'antd-radio-group',
    name: 'Radio Group',
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'radiogroup' }, blockClickProps: [] },
    anatomy: [
        // The options frame: the Radio instances sit in it; Direction writes its layout.
        { id: 'options', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        direction: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'options', field: 'layout' } },
        optionType: { source: 'literal', type: 'enum', options: ['default', 'button'], labels: { default: 'Default', button: 'Button' }, default: 'default', dataAttr: true, node: { key: 'options', field: 'joinChildren', values: { default: false, button: true } } },
        buttonStyle: { source: 'literal', type: 'enum', options: ['outline', 'solid'], labels: { outline: 'Outline', solid: 'Solid' }, default: 'outline', visibleIf: { prop: 'optionType', is: 'button' } },
        block: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'optionType', is: 'button' }, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } }, nodes: [{ key: 'options', field: 'widthSizing', values: { true: 'fill', false: 'hug' } }] },
        buttons: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'optionType', is: 'button' } } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    // The joined bar of buttons: the meeting corners square while optionType is button.
    joint: { box: 'options', prop: 'direction', inner: [], when: 'buttons' },
    slots: [
        // The Radio instances in the options frame. Only Radios go in (accepts and onlyAccepts). A new group starts with two Radios, never fewer
        // than two, and the Plus row adds one.
        {
            id: 'items', name: 'Options', description: 'The Radio buttons of the group', holds: 'instance', accepts: ['radio'], onlyAccepts: true, min: 2, start: 2, showEmpty: true,
            layout: 'horizontal', box: 'options', seed: [{ template: 'radio', props: { label: 'Radio' }, follow: { size: 'size' } }],
            // The export holds the one chosen value (antd Radio.Group `value`, `onChange`).
            checks: 'checked', single: true,
            propagate: { disabled: 'disabled', optionType: { prop: 'button', is: 'button' }, buttonStyle: { prop: 'solid', is: 'solid' }, block: 'block' },
        },
    ],
    tokens: { fromSize: ['gap', 'gapJoined'] },
    tokenKinds: { gap: 'length', gapJoined: 'length' },
    tokenRoles: { gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']), gapJoined: 'gap-overlap' },
    // Joined buttons overlap by their border width.
    persistentStates: { buttons: { prop: 'buttons', marker: true, tokens: { gap: 'gapJoined' } } },
    previewStates: {},
    statePseudo: { buttons: '[data-buttons]' },
    parts: [],
    playOnly: [],
    display: {
        options: { gap: 'gap' },
    },
    events: [],
};
