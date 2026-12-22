/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Watermark (antd Watermark): a container whose background repeats a text tile (the text tilted by an angle, at an opacity, with gaps). Its content is a slot the designer fills. The tile is drawn
// from the props alone, the same one on the canvas (an image fill in tile mode), in Play and in the export (`textTile`, behavior-engine/text-tile.js). It sits UNDER the content: the engine has
// no overlay that stretches over a container that hugs its content, so a child with an opaque fill hides the mark behind it. The colour is a hex prop, not a variable. Ant Design structure only.

/** @type {TemplateSchema} */
export const WATERMARK = {
    id: 'antd-watermark',
    name: 'Watermark',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [{ id: 'contentBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true }],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 400,
    props: {
        text: { source: 'literal', type: 'string', default: 'Midas' },
        fontSize: { source: 'literal', type: 'number', default: 16 },
        // Turned counter-clockwise, in degrees (a prop is a whole number, 0 or more).
        tilt: { source: 'literal', type: 'number', default: 22 },
        opacity: { source: 'literal', type: 'number', default: 15 },
        gapX: { source: 'literal', type: 'number', default: 80 },
        gapY: { source: 'literal', type: 'number', default: 80 },
        color: { source: 'literal', type: 'string', default: '#000000' },
    },
    textTile: { text: 'text', size: 'fontSize', rotate: 'tilt', opacity: 'opacity', gapX: 'gapX', gapY: 'gapY', color: 'color' },
    slots: [
        { id: 'content', name: 'Content', description: 'What the watermark is drawn behind: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'contentBox' },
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
