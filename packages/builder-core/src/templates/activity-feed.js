import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Activity Feed (Modula WDS ActivityFeed): a column of Activity Item instances, three to start; the Plus row adds one. The flags (Connector, Dot, Action) and the avatar shape are the feed's
// and its entries follow them; a new entry takes the feed's Size (creation only). Each entry's Type and text are its own. Turn the connector off on the last entry. Ant Design structure only.

/** @type {TemplateSchema} */
export const ACTIVITY_FEED = {
    id: 'antd-activity-feed',
    name: 'Activity Feed',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [{ id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' }],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 440,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        avatarShape: { source: 'variable', collection: 'Avatar Shape', modes: ['circle', 'square'], defaultMode: 'circle' },
        showConnector: { source: 'literal', type: 'boolean', default: true },
        showDot: { source: 'literal', type: 'boolean', default: true },
        showAction: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        {
            id: 'items', name: 'Entry', description: 'The entries of the feed', holds: 'instance', accepts: ['antd-activity-item'], onlyAccepts: true, min: 1, start: 3, showEmpty: true, fill: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-activity-item', follow: { size: 'size', avatarShape: 'avatarShape' } }],
            propagate: { showConnector: 'showConnector', showDot: 'showDot', showAction: 'showAction' },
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
