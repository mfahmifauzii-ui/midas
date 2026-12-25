import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tab Pane (antd Tabs item `children`): the content a tab shows. A Tabs holds one pane per tab, matched by place, and shows the pane of the active tab only (the
// others are hidden on the canvas; their eye shows them). The body takes anything; it starts with one line of text. Size sets that text's style.

/** @type {TemplateSchema} */
export const TAB_PANE = {
    id: 'antd-tab-pane',
    name: 'Tab Pane',
    primarySlot: 'text',
    element: { tag: 'div', attrs: { role: 'tabpanel' }, blockClickProps: [] },
    anatomy: [
        { id: 'paneBody', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'text', kind: 'text', parent: 'paneBody', fill: true, typography: 'body', defaultText: 'Content of the tab' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        { id: 'content', name: 'Content', description: 'What the tab shows: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'paneBody' },
    ],
    tokens: { fromSize: ['fg', 'bodyTypography'] },
    tokenKinds: { fg: 'color', bodyTypography: 'typography' },
    tokenRoles: {
        fg: 'fg',
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        text: { fill: 'fg', typography: 'bodyTypography' },
    },
    events: [],
};
