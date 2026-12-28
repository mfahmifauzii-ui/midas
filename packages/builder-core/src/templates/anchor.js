import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Anchor (antd Anchor): a column of Anchor Link instances, the navigation of a long page. A new Anchor starts with three links, the first active; the Plus row adds one. Selecting is exclusive in
// the box and the first link stays active when none is. Size is the links' (a new link takes it). The export follows the page's scroll and scrolls to the target. Ant Design structure only.

/** @type {TemplateSchema} */
export const ANCHOR = {
    id: 'antd-anchor',
    name: 'Anchor',
    element: { tag: 'nav', attrs: {}, blockClickProps: [], scrollSpy: true },
    // The export takes antd's items too and holds the active link.
    keyed: { slot: 'links', value: 'activeKey', initial: 'defaultActiveKey', change: 'onChange', shape: 'one', first: true, on: 'active', fields: ['label:title', 'href', 'disabled'] },
    anatomy: [{ id: 'linksBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true }],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 200,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // antd's direction: a column of links with the ink on their left, or a row with the ink along their bottom.
        direction: { source: 'literal', type: 'enum', options: ['vertical', 'horizontal'], default: 'vertical', nodes: [{ key: 'linksBox', field: 'layout' }] },
    },
    slots: [
        {
            id: 'links', name: 'Link', description: 'The links of the anchor', holds: 'instance', accepts: ['antd-anchor-link'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'vertical', box: 'linksBox', seed: [{ template: 'antd-anchor-link', props: { label: 'Section' }, follow: { size: 'size' } }], selected: 'active', propagate: { direction: 'direction' }, fillCounter: true,
        },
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
