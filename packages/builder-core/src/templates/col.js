import { BREAKPOINTS } from '../geometry/grid.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Col (antd Col): a column of a Row, `span` of its 24 columns wide, holding anything. Offset leaves room before it, Order moves its place in the
// row, Push and Pull move it without moving the others. It has no Size. `spanMd` and the like take over from their
// breakpoint's width up (antd's xs to xxl; geometry/grid.js). `flex` (a number, auto, none or a px length) takes
// over from the span. Not built: other CSS flex strings and units, and order, push, pull and flex per breakpoint.

const columnProp = (field, value) => ({ source: 'literal', type: 'number', default: value, node: { key: 'root', field } });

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
    props: {
        span: columnProp('colSpan', 24),
        flex: { source: 'literal', type: 'string', default: '', node: { key: 'root', field: 'colFlex' } },
        offset: columnProp('colOffset', 0),
        order: columnProp('colOrder', 0),
        push: columnProp('colPush', 0),
        pull: columnProp('colPull', 0),
        ...Object.fromEntries(BREAKPOINTS.flatMap(([name]) => [[`span${name}`, columnProp(`colSpan${name}`, null)], [`offset${name}`, columnProp(`colOffset${name}`, null)]])),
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
