import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Image (antd Image): a picture (`src`, an uploaded asset, chosen in the Behavior tab) in a box of its own width and height (antd's width and height).
// With Preview on, hovering shows the mask over the picture (an eye and its text, antd's "Preview") and a click opens the preview over the whole window in Play: the picture
// large on the mask, with zoom out, zoom in, rotate left, rotate right and close (prototype/image-preview.js; Escape and a click on the mask close it too). Size sets the
// mask's icon and text. The canvas draws the picture at rest; the mask starts hidden (the eye in the layers shows it). The export also takes fallback and placeholder
// (`loading`). Not built: PreviewGroup.

const MASK_ICON_TOKENS = { colour: 'maskFg', disabledColour: 'maskFg', size: 'maskIconSize' };

/** @type {TemplateSchema} */
export const IMAGE = {
    id: 'antd-image',
    name: 'Image',
    primarySlot: 'maskText',
    element: { tag: 'div', attrs: { role: 'img' }, blockClickProps: [] },
    anatomy: [
        { id: 'maskBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, startHidden: true, shownWhen: { prop: 'preview', is: true } },
        { id: 'maskIcon', kind: 'icon', parent: 'maskBox', optional: true, managed: true },
        { id: 'maskText', name: 'Mask text', kind: 'text', parent: 'maskBox', optional: true, managed: true, typography: 'mask', shownWhen: { all: [{ prop: 'preview', is: true }, { prop: 'maskText', empty: false }] } },
    ],
    icons: [{ show: 'preview', slot: 'maskIcon', component: 'maskIconComponent', role: 'eyeOn', tokens: MASK_ICON_TOKENS }],
    rootLayout: 'vertical',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        src: { source: 'literal', type: 'image', default: null, node: { key: 'root', field: 'imageFill' } },
        alt: { source: 'literal', type: 'string', default: '' },
        // antd's width and height: the box of the picture (the node's own after that).
        width: { source: 'literal', type: 'number', default: 200, node: { key: 'root', field: 'width' } },
        height: { source: 'literal', type: 'number', default: 200, node: { key: 'root', field: 'height' } },
        // antd's fallback: the picture shown when src fails to load (a URL, the export's; an asset in the file always loads), and placeholder: the placeholder fill while it loads.
        fallback: { source: 'literal', type: 'string', default: '' },
        placeholder: { source: 'literal', type: 'boolean', default: false },
        preview: { source: 'literal', type: 'boolean', default: true },
        maskText: { source: 'literal', type: 'string', default: 'Preview', node: { key: 'maskText', field: 'text' }, visibleIf: { prop: 'preview', is: true } },
        maskIconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'preview', is: true }, remembered: true },
    },
    slots: [
        // The mask is the hover popup: its icon and text are layers of it.
        { id: 'mask', name: 'Mask', description: 'What shows over the picture on hover', holds: 'content', min: 0, showEmpty: false, layout: 'horizontal', box: 'maskBox' },
    ],
    tokens: { fromSize: ['bg', 'placeholderBg', 'maskBg', 'maskFg', 'maskIconSize', 'maskGap', 'maskTypography'] },
    tokenKinds: { bg: 'color', placeholderBg: 'color', maskBg: 'color', maskFg: 'color', maskIconSize: 'length', maskGap: 'length', maskTypography: 'typography' },
    tokenRoles: {
        // The colour under the picture until it loads (antd's image has none: the page shows through).
        bg: 'transparent',
        // antd's image placeholder: the disabled container fill while the picture loads.
        placeholderBg: 'bg-disabled',
        maskBg: 'bg-mask',
        maskFg: 'solid-text',
        maskIconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-sm', 'icon-md', 'icon-lg']),
        maskGap: spaceLadder([4, 4, 4, 6, 8]),
        maskTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
    },
    // Preview only says an attribute on the root: the pointer shows while it is on.
    persistentStates: { preview: { prop: 'preview', tokens: {}, marker: true } },
    previewStates: {},
    statePseudo: { preview: '[data-preview]', hovered: '[data-hovered]' },
    parts: [],
    playOnly: [{ id: 'preview', reason: 'the preview over the window is Play\'s (image-preview.js); the canvas draws the picture' }],
    popups: [{ slot: 'mask', state: 'hovered', openOn: 'hover', cover: true }],
    // The export loads src once to know whether it shows (Play's pictures are assets of the file, which always load): the fallback when it fails, the placeholder fill while it loads.
    loading: { src: 'src', fallback: 'fallback', placeholder: 'placeholder', placeholderBg: 'placeholderBg' },
    // A click on the picture opens the preview while Preview is on (Play only).
    preview: { when: 'preview', mask: 'maskBg', fg: 'maskFg', iconSize: 'maskIconSize', gap: 'maskGap' },
    cursor: [{ when: 'preview', value: 'pointer' }],
    display: {
        root: { fillFallback: 'bg' },
        maskBox: { fill: 'maskBg', gap: 'maskGap' },
        maskIcon: { size: 'maskIconSize' },
        maskText: { fill: 'maskFg', typography: 'maskTypography' },
    },
    events: [],
};
