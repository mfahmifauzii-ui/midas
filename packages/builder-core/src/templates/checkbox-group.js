import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Checkbox Group (antd Checkbox.Group): a row or a column of Checkbox instances. The group has no look of its own: its root holds one frame (the options) that
// lays the Checkboxes out, and the Direction prop writes that frame's layout. Size sets the gap; the Checkboxes follow it. Any number may be checked (a Checkbox's
// own state). Disabled reaches every Checkbox. The export takes `options`, `value`, `defaultValue` and `onChange` (the slot's `checks`), or Checkboxes as children.

/** @type {TemplateSchema} */
export const CHECKBOX_GROUP = {
    id: 'antd-checkbox-group',
    name: 'Checkbox Group',
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'group' }, blockClickProps: [] },
    anatomy: [
        { id: 'options', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        direction: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'options', field: 'layout' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'items', name: 'Options', description: 'The Checkboxes of the group', holds: 'instance', accepts: ['checkbox'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'options', seed: [{ template: 'checkbox', props: { label: 'Option' }, follow: { size: 'size' } }],
            checks: 'checked', propagate: { disabled: 'disabled' },
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']) },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        options: { gap: 'gap' },
    },
    events: [],
};
