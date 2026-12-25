import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Upload Item (one file of antd's Upload list): the file's line (a paperclip, or a turning arc while it uploads; its name; the remove action at the end) and, while it
// uploads, a Progress under the line. Status is antd's (uploading | done | error): an error turns the name and its glyph to the error colour. List type is the Upload's
// (text | picture): a picture item is a bordered row with its thumbnail (`thumbUrl`) in place of the paperclip. Size sets the gaps, the glyph sizes and the text.
// The line takes the subtle fill on hover; the remove action takes the file out (Play) or tells the host (`onClose` in the export). Not built: the preview and
// download actions, picture-card and picture-circle.

const glyph = (id, glyphName, parent, shownWhen, extra = {}) => ({ id, kind: 'glyph', glyph: glyphName, parent, optional: true, managed: true, shownWhen, ...extra });

/** @type {TemplateSchema} */
export const UPLOAD_ITEM = {
    id: 'antd-upload-item',
    name: 'Upload Item',
    primarySlot: 'fileName',
    sampleProps: { fileName: 'document.pdf' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'lineBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // A picture item's thumbnail (antd's 48 x 48): the file's picture over the subtle fill.
        { id: 'thumbBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'listType', is: 'picture' } },
        // A text item's glyph: the turning arc while the file uploads (antd's LoadingOutlined), else the paperclip.
        glyph('loading', 'feedbackValidating', 'lineBox', { prop: 'showLoading', is: true }, { spin: { seconds: 1 } }),
        glyph('clip', 'paperClip', 'lineBox', { prop: 'showClip', is: true }),
        { id: 'fileName', name: 'Name', kind: 'text', parent: 'lineBox', fill: true, typography: 'name', defaultText: 'document.pdf' },
        // The remove action: a press of its own (the bin).
        { id: 'removeBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'showRemoveIcon', is: true } },
        glyph('remove', 'delete', 'removeBox', { prop: 'showRemoveIcon', is: true }),
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        fileName: { source: 'literal', type: 'string', default: 'document.pdf', node: { key: 'fileName', field: 'text' } },
        // antd's file status; uploading shows a Progress under the line.
        status: { source: 'literal', type: 'enum', options: ['uploading', 'done', 'error'], labels: { uploading: 'Uploading', done: 'Done', error: 'Error' }, default: 'done', dataAttr: true },
        // Set by the Upload (propagate): antd's listType.
        listType: { source: 'literal', type: 'enum', options: ['text', 'picture'], labels: { text: 'Text', picture: 'Picture' }, default: 'text', control: 'segmented', dataAttr: true },
        thumbUrl: { source: 'literal', type: 'image', default: null, visibleIf: { prop: 'listType', is: 'picture' }, node: { key: 'thumbBox', field: 'imageFill' } },
        showRemoveIcon: { source: 'literal', type: 'boolean', default: true },
        // Set by the Upload (propagate).
        disabled: { source: 'literal', type: 'boolean', default: false },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'error' } } },
        isPicture: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'listType', is: 'picture' } } },
        showLoading: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'listType', is: 'text' }, { prop: 'status', is: 'uploading' }] } } },
        showClip: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'listType', is: 'text' }, { any: [{ prop: 'status', is: 'done' }, { prop: 'status', is: 'error' }] }] } } },
    },
    slots: [
        { id: 'progress', name: 'Progress', description: 'The bar shown while the file uploads', holds: 'instance', accepts: ['antd-progress'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, shownWhen: { prop: 'status', is: 'uploading' }, seed: [{ template: 'antd-progress', follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'pictureInset', 'gap', 'radius', 'borderWidth', 'glyphSize', 'thumbSize', 'nameTypography', 'bg', 'bg-hover', 'border', 'rootBorderWidth', 'fg', 'glyphFg', 'actionFg', 'actionHover', 'errorFg', 'thumbBg', 'fg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', pictureInset: 'length', gap: 'length', radius: 'length', borderWidth: 'length', glyphSize: 'length', thumbSize: 'length', nameTypography: 'typography',
        bg: 'color', 'bg-hover': 'color', border: 'color', rootBorderWidth: 'length', fg: 'color', glyphFg: 'color', actionFg: 'color', actionHover: 'color', errorFg: 'color', thumbBg: 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        // antd's text item: 4 across, 2 down around the line, the radius of a small control; a picture item is an 8 inset bordered row.
        paddingX: spaceLadder([4, 4, 4, 8, 8]),
        paddingY: spaceLadder([2, 2, 2, 4, 4]),
        pictureInset: spaceLadder([4, 8, 8, 8, 12]),
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap', 'gap', 'gap-lg']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius-sm', 'radius', 'radius']),
        borderWidth: 'border-width',
        // A text item has no border; a picture item has the line width.
        rootBorderWidth: 'border-width-none',
        glyphSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-sm', 'icon-md']),
        thumbSize: spaceLadder([32, 40, 48, 48, 56]),
        nameTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        bg: 'transparent',
        'bg-hover': 'bg-subtle',
        border: 'border',
        fg: 'fg',
        glyphFg: 'fg-secondary',
        actionFg: 'fg-secondary',
        actionHover: 'fg',
        errorFg: 'error',
        thumbBg: 'bg-subtle',
        'fg-disabled': 'fg-disabled',
    },
    // An error turns the name and the glyph red; a picture item is bordered; disabled is declared last, so it wins.
    persistentStates: {
        isError: { prop: 'isError', tokens: { fg: 'errorFg', glyphFg: 'errorFg', border: 'errorFg' }, marker: true },
        isPicture: { prop: 'isPicture', tokens: { paddingX: 'pictureInset', paddingY: 'pictureInset', rootBorderWidth: 'borderWidth' }, marker: true },
        // Only say an attribute on the root: the glyphs are drawn while they hold.
        showLoading: { prop: 'showLoading', tokens: {}, marker: true },
        showClip: { prop: 'showClip', tokens: {}, marker: true },
        showRemoveIcon: { prop: 'showRemoveIcon', tokens: {}, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', glyphFg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { isError: '[data-is-error]', isPicture: '[data-is-picture]', showLoading: '[data-show-loading]', showClip: '[data-show-clip]', showRemoveIcon: '[data-show-remove-icon]', disabled: ':disabled', hover: ':hover' },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    press: [{ slot: 'removeBox', dismiss: true, hoverFill: 'actionHover', glyph: 'remove' }],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'rootBorderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        lineBox: { gap: 'gap' },
        thumbBox: { fillFallback: 'thumbBg', radius: 'radius', size: 'thumbSize' },
        loading: { fill: 'glyphFg', size: 'glyphSize' },
        clip: { fill: 'glyphFg', size: 'glyphSize' },
        fileName: { fill: 'fg', typography: 'nameTypography' },
        remove: { fill: 'actionFg', size: 'glyphSize' },
    },
    events: [],
};
