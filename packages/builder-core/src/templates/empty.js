import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';
import { TEXT_STYLES } from './typography-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Empty (antd Empty): a centred placeholder for a missing list or result. It holds an image (a placeholder shape in a content slot, shown by hasImage),
// a description (a managed text, made while the text is not empty) and an action (a content slot of Buttons or Links, shown by hasAction). Every size is a
// token of the Size mode: the image box, the gap between the parts and the description's text style. Ant Design structure only; the colour is the secondary text.

/** The image size of each Size mode (antd's empty image is 40 px, a larger one at the bigger sizes). */
const IMAGE_SIZE = roleLadder(['space-40', 'space-40', 'space-56', 'space-64', 'space-72']);

/** @type {TemplateSchema} */
export const EMPTY = {
    id: 'antd-empty',
    name: 'Empty',
    primarySlot: 'description',
    sampleProps: { description: 'No Data' },
    // A non-interactive block: no disabled state, so no disabled attribute, rule or guard.
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        // antd's image: anything (a ReactNode there). It starts as a placeholder rectangle the designer replaces.
        { id: 'pictureBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'hasImage', is: true } },
        { id: 'description', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    slots: [
        { id: 'picture', name: 'Image', description: 'The picture above the description: anything', holds: 'content', min: 0, showEmpty: true, layout: 'vertical', box: 'pictureBox', shownWhen: { prop: 'hasImage', is: true }, seedOnCreate: true, seed: [{ shape: 'rect', name: 'Image placeholder', fill: 'placeholder-fill', radius: 'placeholderRadius' }] },
        // The action is an instance (a Button or a Link) that sits under the description, shown while hasAction is on.
        { id: 'action', name: 'Action', description: 'A Button or Link under the description', holds: 'instance', min: 0, max: 1, accepts: ['button', 'antd-link'], onlyAccepts: true, required: true, layout: 'horizontal', shownWhen: { prop: 'hasAction', is: true }, seed: [{ template: 'button', props: { label: 'Action' }, follow: { size: 'size' } }] },
    ],
    rootLayout: 'vertical',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        hasImage: { source: 'literal', type: 'boolean', default: true, requires: ['size'] },
        description: { source: 'literal', type: 'string', default: 'No Data', node: { key: 'description', field: 'text' } },
        // antd's image Empty.PRESENTED_IMAGE_SIMPLE: a smaller image (the one for a list or a table).
        image: { source: 'literal', type: 'enum', options: ['default', 'simple'], labels: { default: 'Default', simple: 'Simple' }, default: 'default', visibleIf: { prop: 'hasImage', is: true } },
        simple: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'image', is: 'simple' } } },
        hasAction: { source: 'literal', type: 'boolean', default: false, requires: ['size'] },
    },
    tokens: {
        fromSize: ['imageSize', 'imageSizeSimple', 'gap', 'labelTypography', 'fg-secondary', 'placeholder-fill', 'placeholderRadius'],
    },
    tokenKinds: { 'fg-secondary': 'color', 'placeholder-fill': 'color', placeholderRadius: 'length', imageSize: 'length', imageSizeSimple: 'length', gap: 'length', labelTypography: 'typography' },
    tokenRoles: {
        'fg-secondary': 'fg-tertiary',
        'placeholder-fill': 'fill-secondary',
        placeholderRadius: 'radius',
        imageSize: IMAGE_SIZE,
        imageSizeSimple: roleLadder(['space-24', 'space-28', 'space-40', 'space-48', 'space-56']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        labelTypography: TEXT_STYLES,
    },
    persistentStates: { simple: { prop: 'simple', marker: true, tokens: { imageSize: 'imageSizeSimple' } } },
    previewStates: {},
    statePseudo: { simple: '[data-simple]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        pictureBox: { size: 'imageSize' },
        description: { fill: 'fg-secondary', typography: 'labelTypography' },
    },
    events: [],
};
