import { BREAKPOINTS } from '../geometry/grid.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Col (antd Col): a column of a Row, `span` of its 24 columns wide (0 hides it), holding anything. Offset leaves room before it, Order moves
// its place in the row, Push and Pull move it without moving the others, `flex` (a number, auto, none, a px or % length, or grow shrink basis)
// takes over from the span. Each also takes over from a breakpoint's width up (antd's xs to xxxl, `spanMd`; geometry/grid.js). It has no Size.

const columnProp = (field, value) => ({ source: 'literal', type: 'number', default: value, node: { key: 'root', field } });

const flexProp = field => ({ source: 'literal', type: 'string', default: '', node: { key: 'root', field } });

/** @type {TemplateSchema} */
export const COL = {
    id: 'antd-col',
    name: 'Col',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'body', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 200,
    // A block, as antd's: the export fills its parent, and the width above is the canvas's own.
    rootBlock: true,
    props: {
        span: columnProp('colSpan', 24),
        flex: flexProp('colFlex'),
        offset: columnProp('colOffset', 0),
        order: columnProp('colOrder', 0),
        push: columnProp('colPush', 0),
        pull: columnProp('colPull', 0),
        ...Object.fromEntries(BREAKPOINTS.flatMap(([name, min]) => {
            const group = min ? `${name.toLowerCase()} · ≥ ${min}px` : name.toLowerCase();
            const grouped = (prop, def) => [prop + name, { ...def, group, label: prop[0].toUpperCase() + prop.slice(1) }];
            return [
                grouped('span', columnProp(`colSpan${name}`, null)),
                grouped('flex', flexProp(`colFlex${name}`)),
                ...['offset', 'order', 'push', 'pull'].map(prop => grouped(prop, columnProp(`col${prop[0].toUpperCase()}${prop.slice(1)}${name}`, null))),
            ];
        })),
    },
    slots: [
        { id: 'content', name: 'Content', description: 'The content of the column: anything', holds: 'content', min: 0, showEmpty: true, seedOnCreate: true, layout: 'vertical', box: 'body', seed: [{ template: 'antd-text', props: { label: 'Col' } }] },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
