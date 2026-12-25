import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Upload Item (one file of antd's Upload list): the file's line (a paperclip, or a turning arc while it uploads; its name; the remove action at the end) and, while it
// uploads, a Progress under the line. Status is antd's (uploading | done | error): an error turns the name and its glyph to the error colour. List type is the Upload's
// (text | picture): a picture item is a bordered row with its thumbnail (`thumbUrl`) in place of the paperclip. Size sets the gaps, the glyph sizes and the text.
// The line takes the subtle fill on hover; the remove action takes the file out (Play) or tells the host (`onClose` in the export); the download action (antd's
// showDownloadIcon) tells the host (`onDownload`). picture-card and picture-circle are antd's cards: a bordered square (or circle) the size of the Upload's card, filled
// by the thumbnail; while the pointer is over it (the hover state) a mask shows the preview (Play opens the picture large; the export calls `onPreview`), download and
// remove actions.

const glyph = (id, glyphName, parent, shownWhen, extra = {}) => ({ id, kind: 'glyph', glyph: glyphName, parent, optional: true, managed: true, shownWhen, ...extra });

/** @type {TemplateSchema} */
export const UPLOAD_ITEM = {
    id: 'antd-upload-item',
    name: 'Upload Item',
    primarySlot: 'fileName',
    sampleProps: { fileName: 'document.pdf' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // A list item is its line; a card hides it and shows the thumbnail instead.
        { id: 'lineBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, hideWhen: 'isCard' },
        // A picture item's thumbnail (antd's 48 x 48): the file's picture over the subtle fill.
        { id: 'thumbBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'listType', is: 'picture' } },
        // A text item's glyph: the turning arc while the file uploads (antd's LoadingOutlined), else the paperclip.
        glyph('loading', 'feedbackValidating', 'lineBox', { prop: 'showLoading', is: true }, { spin: { seconds: 1 } }),
        glyph('clip', 'paperClip', 'lineBox', { prop: 'showClip', is: true }),
        { id: 'fileName', name: 'Name', kind: 'text', parent: 'lineBox', fill: true, typography: 'name', defaultText: 'document.pdf' },
        // The download action (antd's showDownloadIcon), then the remove action: each a press of its own.
        { id: 'downloadBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'listDownload', is: true } },
        glyph('download', 'download', 'downloadBox', { prop: 'listDownload', is: true }),
        { id: 'removeBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'listRemove', is: true } },
        glyph('remove', 'delete', 'removeBox', { prop: 'listRemove', is: true }),
        // A card's thumbnail fills it (the card is the Upload's card size).
        { id: 'cardThumb', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true, fillV: true, managed: true, shownWhen: { prop: 'isCard', is: true } },
        // The card's mask over the thumbnail: clear at rest, antd's mask with the preview, download and remove actions while the pointer is over the card (the hover state).
        { id: 'maskBox', kind: 'frame', parent: 'cardThumb', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true, fillV: true, managed: true, shownWhen: { prop: 'isCard', is: true } },
        { id: 'previewBox', kind: 'frame', parent: 'maskBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'cardPreview', is: true } },
        glyph('previewIcon', 'eye', 'previewBox', { prop: 'cardPreview', is: true }),
        { id: 'cardDownloadBox', kind: 'frame', parent: 'maskBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'cardDownload', is: true } },
        glyph('cardDownload', 'download', 'cardDownloadBox', { prop: 'cardDownload', is: true }),
        { id: 'cardRemoveBox', kind: 'frame', parent: 'maskBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'cardRemove', is: true } },
        glyph('cardRemove', 'delete', 'cardRemoveBox', { prop: 'cardRemove', is: true }),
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
        listType: { source: 'literal', type: 'enum', options: ['text', 'picture', 'picture-card', 'picture-circle'], labels: { text: 'Text', picture: 'Picture', 'picture-card': 'Picture card', 'picture-circle': 'Picture circle' }, default: 'text', dataAttr: true },
        thumbUrl: { source: 'literal', type: 'image', default: null, visibleIf: { any: [{ prop: 'listType', is: 'picture' }, { prop: 'listType', is: 'picture-card' }, { prop: 'listType', is: 'picture-circle' }] }, node: { key: 'thumbBox', field: 'imageFill' }, nodes: [{ key: 'cardThumb', field: 'imageFill' }] },
        // antd's showUploadList: the actions an item shows (preview on a card only).
        showPreviewIcon: { source: 'literal', type: 'boolean', default: true },
        showDownloadIcon: { source: 'literal', type: 'boolean', default: false },
        showRemoveIcon: { source: 'literal', type: 'boolean', default: true },
        // Set by the Upload (propagate).
        disabled: { source: 'literal', type: 'boolean', default: false },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'error' } } },
        isPicture: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'listType', is: 'picture' } } },
        // A card hugs its thumbnail (the card size is its least size); a list item keeps its width.
        isCard: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'listType', is: 'picture-card' }, { prop: 'listType', is: 'picture-circle' }] } }, node: { key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fixed' } } },
        isCircle: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'listType', is: 'picture-circle' } } },
        listDownload: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showDownloadIcon', is: true }, { prop: 'isCard', is: false }] } } },
        listRemove: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'showRemoveIcon', is: true }, { prop: 'isCard', is: false }] } } },
        cardPreview: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showPreviewIcon', is: true }, { prop: 'isCard', is: true }] } } },
        cardDownload: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showDownloadIcon', is: true }, { prop: 'isCard', is: true }] } } },
        cardRemove: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'showRemoveIcon', is: true }, { prop: 'isCard', is: true }] } } },
        showLoading: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'listType', is: 'text' }, { prop: 'status', is: 'uploading' }] } } },
        showClip: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'listType', is: 'text' }, { any: [{ prop: 'status', is: 'done' }, { prop: 'status', is: 'error' }] }] } } },
    },
    slots: [
        { id: 'progress', name: 'Progress', description: 'The bar shown while the file uploads', holds: 'instance', accepts: ['antd-progress'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, shownWhen: { prop: 'status', is: 'uploading' }, seed: [{ template: 'antd-progress', props: { showInfo: false }, follow: { size: 'size' } }] },

    ],
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'pictureInset', 'gap', 'radius', 'radiusFull', 'borderWidth', 'glyphSize', 'thumbSize', 'rootMin', 'cardSize', 'nameTypography', 'bg', 'bg-hover', 'border', 'rootBorderWidth', 'fg', 'glyphFg', 'actionFg', 'actionHover', 'errorFg', 'thumbBg', 'fg-disabled',
            'maskBg', 'maskFg', 'mask-bg-hover', 'mask-fg-hover', 'maskIconSize', 'maskGap'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', pictureInset: 'length', gap: 'length', radius: 'length', radiusFull: 'length', borderWidth: 'length', glyphSize: 'length', thumbSize: 'length', rootMin: 'length', cardSize: 'length', nameTypography: 'typography',
        maskBg: 'color', maskFg: 'color', 'mask-bg-hover': 'color', 'mask-fg-hover': 'color', maskIconSize: 'length', maskGap: 'length',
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
        // A card is at least the Upload's card size across and down (antd's 102 at the middle step, here 96); a list item has no least size.
        rootMin: 'space-0',
        cardSize: spaceLadder([64, 72, 96, 120, 160]),
        radiusFull: 'radius-full',
        // The card's mask: antd's colorBgMask, with white actions.
        maskBg: 'transparent',
        maskFg: 'transparent',
        'mask-bg-hover': 'bg-mask',
        'mask-fg-hover': 'solid-text',
        maskIconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        maskGap: spaceLadder([4, 4, 8, 8, 12]),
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
        isCard: { prop: 'isCard', tokens: { paddingX: 'pictureInset', paddingY: 'pictureInset', rootBorderWidth: 'borderWidth', rootMin: 'cardSize' }, marker: true },
        // A circle card is round, and so is its thumbnail.
        isCircle: { prop: 'isCircle', tokens: { radius: 'radiusFull' }, marker: true },
        listDownload: { prop: 'listDownload', tokens: {}, marker: true },
        listRemove: { prop: 'listRemove', tokens: {}, marker: true },
        cardPreview: { prop: 'cardPreview', tokens: {}, marker: true },
        cardDownload: { prop: 'cardDownload', tokens: {}, marker: true },
        cardRemove: { prop: 'cardRemove', tokens: {}, marker: true },
        // Only say an attribute on the root: the glyphs are drawn while they hold.
        showLoading: { prop: 'showLoading', tokens: {}, marker: true },
        showClip: { prop: 'showClip', tokens: {}, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', glyphFg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover', maskBg: 'mask-bg-hover', maskFg: 'mask-fg-hover' } },
    statePseudo: {
        isError: '[data-is-error]', isPicture: '[data-is-picture]', isCard: '[data-is-card]', isCircle: '[data-is-circle]', showLoading: '[data-show-loading]', showClip: '[data-show-clip]',
        listDownload: '[data-list-download]', listRemove: '[data-list-remove]', cardPreview: '[data-card-preview]', cardDownload: '[data-card-download]', cardRemove: '[data-card-remove]', disabled: ':disabled', hover: ':hover',
    },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    press: [
        { slot: 'removeBox', dismiss: true, hoverFill: 'actionHover', glyph: 'remove' },
        { slot: 'downloadBox', report: 'onDownload', hoverFill: 'actionHover', glyph: 'download' },
        { slot: 'previewBox', report: 'onPreview', preview: { frame: 'cardThumb', mask: 'mask-bg-hover', fg: 'mask-fg-hover', iconSize: 'maskIconSize', gap: 'maskGap' } },
        { slot: 'cardDownloadBox', report: 'onDownload' },
        { slot: 'cardRemoveBox', dismiss: true },
    ],

    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'rootBorderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap', minWidth: 'rootMin', minHeight: 'rootMin' },
        cardThumb: { fillFallback: 'thumbBg', radius: 'radius' },
        maskBox: { fill: 'maskBg', gap: 'maskGap', radius: 'radius' },
        previewIcon: { fill: 'maskFg', size: 'maskIconSize' },
        cardDownload: { fill: 'maskFg', size: 'maskIconSize' },
        cardRemove: { fill: 'maskFg', size: 'maskIconSize' },
        download: { fill: 'actionFg', size: 'glyphSize' },
        lineBox: { gap: 'gap' },
        thumbBox: { fillFallback: 'thumbBg', radius: 'radius', size: 'thumbSize' },
        loading: { fill: 'glyphFg', size: 'glyphSize' },
        clip: { fill: 'glyphFg', size: 'glyphSize' },
        fileName: { fill: 'fg', typography: 'nameTypography' },
        remove: { fill: 'actionFg', size: 'glyphSize' },
    },
    events: [],
};
