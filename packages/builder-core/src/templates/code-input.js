import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// The OTP Input and the PIN Input (Modula WDS) share one shape: a row of Code Cells, `length` of them (a count box: no Plus), each showing the character of its place in `value`.
// The PIN masks the characters (Masked, on by default) and starts with four cells; the OTP shows them and starts with six. Appearance, Status and Size are the root's and the cells follow them
// (seed follow). Disabled reaches every cell. Typing, moving between cells, pasting and the numeric filter are not built (they need a Play input). Ant Design structure only.

/**
 * A code input's schema.
 * @param {{ id: string, name: string, length: number, masked: boolean }} spec
 * @returns {TemplateSchema}
 */
export function codeInputSchema({ id, name, length, masked }) {
    return {
        id,
        name,
        element: { tag: 'div', attrs: { role: 'group' }, blockClickProps: [] },
        anatomy: [{ id: 'cellsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' }],
        icons: [],
        rootLayout: 'horizontal',
        rootAlign: 'center',
        rootPrimaryAlign: 'start',
        props: {
            size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
            appearance: { source: 'variable', collection: 'Appearance', modes: ['box', 'underline'], defaultMode: 'box', control: 'segmented' },
            status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'success'], defaultMode: 'default' },
            length: { source: 'literal', type: 'number', default: length },
            value: { source: 'literal', type: 'string', default: '' },
            ...(masked ? { masked: { source: 'literal', type: 'boolean', default: true } } : {}),
            disabled: { source: 'literal', type: 'boolean', default: false },
        },
        slots: [
            {
                id: 'cells', name: 'Cell', description: 'The cells of the row, one per character', holds: 'instance', accepts: ['antd-code-cell'], onlyAccepts: true, min: 1, showEmpty: true,
                layout: 'horizontal', box: 'cellsBox', seed: [{ template: 'antd-code-cell', follow: { size: 'size', appearance: 'appearance', status: 'status' } }], count: 'length',
                propagate: { disabled: 'disabled' },
                // Each cell shows the character of its place in the value (a dot while masked).
                charBy: { prop: 'char', value: 'value', ...(masked ? { mask: 'masked' } : {}) },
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
        display: { cellsBox: { gap: 'gap' } },
        events: [],
    };
}
