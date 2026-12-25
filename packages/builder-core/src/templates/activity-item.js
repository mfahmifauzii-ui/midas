import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Activity Item (Modula WDS ActivityFeed): one entry of a feed. A rail on the start side holds the person's Avatar and, under it, the connector to the next entry; the column beside it
// has a head row (the name, a dot that says the person is online, the time, and an action button at the end), a description and the entry's own content by Type: default (nothing more),
// text (a quote), file (a File Card), labels (Tags) or chat (a message in a bubble). Avatar shape follows Rounded, Size is the five Midas steps. The feed sets the flags (Connector, Dot,
// Action); turn the connector off on the last entry. Ant Design structure only.

/** The entry's content by Type: one block of the column shows for each. */
const TYPES = ['default', 'text', 'file', 'labels', 'chat'];

/** @type {TemplateSchema} */
export const ACTIVITY_ITEM = {
    id: 'antd-activity-item',
    name: 'Activity Item',
    primarySlot: 'name',
    sampleProps: { name: 'Jane Doe', time: '5 mins ago' },
    element: { tag: 'li', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'rail', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'connector', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: { prop: 'showConnector', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'headRow', kind: 'frame', parent: 'textBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'name', name: 'Name', kind: 'text', parent: 'headRow', optional: true, managed: true, typography: 'name', shownWhen: { prop: 'name', empty: false } },
        { id: 'time', name: 'Time', kind: 'text', parent: 'headRow', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'time', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'description', empty: false } },
        { id: 'quote', name: 'Quote', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'text', shownWhen: { all: [{ prop: 'isText', is: true }, { prop: 'text', empty: false }] } },
        { id: 'bubble', kind: 'frame', parent: 'textBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'isChat', is: true } },
        { id: 'message', name: 'Message', kind: 'text', parent: 'bubble', optional: true, managed: true, typography: 'text', shownWhen: { all: [{ prop: 'isChat', is: true }, { prop: 'message', empty: false }] } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The avatar is a circle, or rounded (a square with the Avatar's radius).
        avatarShape: { source: 'variable', collection: 'Avatar Shape', modes: ['circle', 'square'], defaultMode: 'circle' },
        type: { source: 'literal', type: 'enum', options: TYPES, default: 'default' },
        name: { source: 'literal', type: 'string', default: 'Jane Doe', node: { key: 'name', field: 'text' } },
        time: { source: 'literal', type: 'string', default: '5 mins ago', node: { key: 'time', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        text: { source: 'literal', type: 'string', default: 'Lorem ipsum dolor sit amet consectetur.', node: { key: 'quote', field: 'text' }, visibleIf: { prop: 'type', is: 'text' } },
        message: { source: 'literal', type: 'string', default: 'I am messaging you right now.', node: { key: 'message', field: 'text' }, visibleIf: { prop: 'type', is: 'chat' } },
        online: { source: 'literal', type: 'boolean', default: false },
        showConnector: { source: 'literal', type: 'boolean', default: true },
        showDot: { source: 'literal', type: 'boolean', default: true },
        showAction: { source: 'literal', type: 'boolean', default: true },
        // Read from the others (never stored): which block the Type shows, and whether the online dot is drawn.
        isText: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'type', is: 'text' } } },
        isChat: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'type', is: 'chat' } } },
        isFile: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'type', is: 'file' } } },
        isLabels: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'type', is: 'labels' } } },
        dotShown: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showDot', is: true }, { prop: 'online', is: true }] } } },
    },
    slots: [
        { id: 'avatar', name: 'Avatar', description: 'The person', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'rail', seedOnCreate: true, seed: [{ template: 'antd-avatar', follow: { size: 'size', shape: 'avatarShape' } }] },
        { id: 'onlineDot', name: 'Online dot', description: 'A dot Badge: the person is online', holds: 'instance', accepts: ['antd-badge'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'headRow', shownWhen: { prop: 'dotShown', is: true }, seed: [{ template: 'antd-badge', props: { type: 'dot' }, follow: { size: 'size' } }] },
        { id: 'action', name: 'Action', description: 'A button at the end of the head', holds: 'instance', accepts: ['icon-button', 'button'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'headRow', shownWhen: { prop: 'showAction', is: true }, seed: [{ template: 'icon-button', icon: 'ellipsis', modes: { variant: 'text' }, follow: { size: 'size' } }] },
        { id: 'file', name: 'File', description: 'The file of the entry', holds: 'instance', accepts: ['antd-upload-item'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, parent: 'textBox', shownWhen: { prop: 'isFile', is: true }, seed: [{ template: 'antd-upload-item', follow: { size: 'size' } }] },
        { id: 'labels', name: 'Label', description: 'The labels of the entry', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', parent: 'textBox', shownWhen: { prop: 'isLabels', is: true }, seed: [{ template: 'antd-tag', props: { label: 'Label' }, follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['gap', 'textGap', 'connectorLength', 'connectorThickness', 'bubblePadding', 'bubbleRadius', 'nameTypography', 'noteTypography', 'textTypography', 'fgName', 'fgText', 'fgNote', 'connector-bg', 'bubble-bg'],
    },
    tokenKinds: {
        gap: 'length', textGap: 'length', connectorLength: 'length', connectorThickness: 'length', bubblePadding: 'length', bubbleRadius: 'length',
        nameTypography: 'typography', noteTypography: 'typography', textTypography: 'typography',
        fgName: 'color', fgText: 'color', fgNote: 'color', 'connector-bg': 'color', 'bubble-bg': 'color',
    },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 4, 4, 6, 8]),
        connectorLength: spaceLadder([16, 20, 24, 32, 40]),
        connectorThickness: 'tab-indicator-height',
        bubblePadding: spaceLadder([6, 8, 12, 12, 16]),
        bubbleRadius: 'radius',
        nameTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        noteTypography: roleLadder(['text-xs', 'text-xs', 'text-xs', 'text-sm', 'text-base']),
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        fgName: 'fg',
        fgText: 'fg-secondary',
        fgNote: 'fg-secondary',
        'connector-bg': 'border-secondary',
        'bubble-bg': 'bg-subtle',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        connector: { fill: 'connector-bg', width: 'connectorThickness', height: 'connectorLength' },
        textBox: { gap: 'textGap' },
        headRow: { gap: 'gap' },
        bubble: { fill: 'bubble-bg', radius: 'bubbleRadius', paddingX: 'bubblePadding', paddingY: 'bubblePadding' },
        name: { fill: 'fgName', typography: 'nameTypography' },
        time: { fill: 'fgNote', typography: 'noteTypography' },
        description: { fill: 'fgText', typography: 'textTypography' },
        quote: { fill: 'fgText', typography: 'textTypography' },
        message: { fill: 'fgName', typography: 'textTypography' },
    },
    events: [],
};
