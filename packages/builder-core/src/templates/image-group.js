import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Image Group (antd Image.PreviewGroup): a row of Image instances whose previews are one: a click on a picture opens it, and the preview steps through the group's pictures
// with the previous and next arrows, the arrow keys, and says which one it is ("2 / 3"). The group has no look of its own: its root holds the frame that lays the Images out.
// Size sets the gap; the Images follow it. Preview reaches every Image. Three to start, the Plus row adds one.

/** @type {TemplateSchema} */
export const IMAGE_GROUP = {
    id: 'antd-image-group',
    name: 'Image Group',
    // The Images inside find their group by it (image-preview.js, and the export's preview).
    element: { tag: 'div', attrs: { role: 'group', 'data-image-group': '' }, blockClickProps: [] },
    anatomy: [
        { id: 'imagesBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        preview: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        {
            id: 'items', name: 'Image', description: 'The pictures of the group', holds: 'instance', accepts: ['antd-image'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'imagesBox', seed: [{ template: 'antd-image', props: { width: 120, height: 120 }, follow: { size: 'size' } }],
            propagate: { preview: 'preview' },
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
    display: { imagesBox: { gap: 'gap' } },
    events: [],
};
