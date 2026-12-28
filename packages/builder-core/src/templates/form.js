import { DEFAULT_SIZE_MODE, SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Form (antd Form): a column (or, inline, a row) of Form Items over the buttons that submit them. The form has no look of its own; Size sets the space between items, and
// its layout, label alignment and Disabled reach every item. The export is a <form> that collects the items' values by their `name` and calls onFinish once every rule
// passes (`form`, form-export.js).

/** @type {TemplateSchema} */
export const FORM = {
    id: 'antd-form',
    name: 'Form',
    form: { items: 'items' },
    element: { tag: 'form', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'actionsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 400,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        layout: { source: 'literal', type: 'enum', options: ['vertical', 'horizontal', 'inline'], labels: { vertical: 'Vertical', horizontal: 'Horizontal', inline: 'Inline' }, default: 'vertical', node: { key: 'itemsBox', field: 'layout', values: { vertical: 'vertical', horizontal: 'vertical', inline: 'horizontal' } } },
        labelAlign: { source: 'literal', type: 'enum', options: ['left', 'right'], labels: { left: 'Left', right: 'Right' }, default: 'left' },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'items', name: 'Items', description: 'The Form Items', prop: 'children', holds: 'instance', accepts: ['formitem'], onlyAccepts: true, min: 1, start: 2, showEmpty: true,
            layout: 'vertical', box: 'itemsBox', fillCounter: true, seed: [{ template: 'formitem', follow: { size: 'size' } }],
            propagate: { layout: { prop: 'layout', map: { vertical: 'vertical', horizontal: 'horizontal', inline: 'vertical' } }, labelAlign: 'labelAlign', disabled: 'disabled' },
        },
        {
            id: 'actions', name: 'Actions', description: 'The buttons that submit or reset', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 3, showEmpty: true,
            layout: 'horizontal', box: 'actionsBox', seed: [{ template: 'button', props: { label: 'Submit', htmlType: 'submit' }, modes: { variant: 'solid', color: 'primary' }, follow: { size: 'size' } }],
        },
    ],
    tokens: { fromSize: ['gap', 'actionGap'] },
    tokenKinds: { gap: 'length', actionGap: 'length' },
    tokenRoles: { gap: spaceLadder([16, 20, 24, 24, 32]), actionGap: spaceLadder([8, 8, 8, 8, 12]) },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { root: { gap: 'gap' }, itemsBox: { gap: 'gap' }, actionsBox: { gap: 'actionGap' } },
    events: [],
};
