/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Col (antd Col): a column of a Row, `span` of its 24 columns wide, holding anything. Offset leaves room before it, Order moves its place in the
// row, Push and Pull move it without moving the others. It has no Size. Not built yet: `flex` and the breakpoints.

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
        offset: columnProp('colOffset', 0),
        order: columnProp('colOrder', 0),
        push: columnProp('colPush', 0),
        pull: columnProp('colPull', 0),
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
