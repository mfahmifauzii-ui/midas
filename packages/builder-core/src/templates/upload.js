import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Upload (antd Upload and Upload.Dragger): the trigger, then the list of files. Type select is antd's Upload: the trigger is a Button ("Click to Upload" with the upload
// icon); type drag is antd's Dragger: a dashed drop area with its icon, text and hint. The list holds Upload Items (one to start; the Plus row adds one) and passes them the
// List type (text | picture) and Disabled. In Play a click on the trigger picks files and a drop brings them (upload.js): Multiple, Accept and Max count apply, and the
// remove action takes a file out; the export hands the files to `onFiles` (the host keeps the list). Size sets the drop area and the list's gaps; the Button and the items
// follow it. List type picture-card and picture-circle are antd's cards: the files are cards in a wrapping row and the trigger is a dashed card after them, its plus over
// its text. Show preview, Show download and Show remove are antd's showUploadList: the actions each item shows. Directory is antd's: the dialog picks a folder and every
// file in it is taken (as with Multiple). Not built: the label (FormItem's).

/** @type {TemplateSchema} */
export const UPLOAD = {
    id: 'antd-upload',
    name: 'Upload',
    primarySlot: 'dragText',
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [], itemRender: true },
    anatomy: [
        // antd's Upload: the Button is the trigger.
        { id: 'selectBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { all: [{ prop: 'type', is: 'select' }, { prop: 'isCard', is: false }] } },
        // antd's Dragger: a dashed area across the Upload, its icon over the text and the hint.
        { id: 'dragBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', fill: true, borderStyle: 'dashed', managed: true, shownWhen: { prop: 'type', is: 'drag' } },
        { id: 'dragIcon', kind: 'glyph', glyph: 'inbox', parent: 'dragBox', optional: true, managed: true, shownWhen: { prop: 'type', is: 'drag' } },
        { id: 'dragText', name: 'Text', kind: 'text', parent: 'dragBox', optional: true, managed: true, fill: true, align: 'center', typography: 'dragText', shownWhen: { all: [{ prop: 'type', is: 'drag' }, { prop: 'dragText', empty: false }] } },
        { id: 'hintText', name: 'Hint', kind: 'text', parent: 'dragBox', optional: true, managed: true, fill: true, align: 'center', typography: 'hint', shownWhen: { all: [{ prop: 'type', is: 'drag' }, { prop: 'hint', empty: false }] } },
        // The list: a column of items, or a wrapping row of cards that hugs them.
        { id: 'listBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop: 'showUploadList', is: true } },
        // antd's picture-card trigger: a dashed card after the files, a plus over its text.
        { id: 'cardBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', borderStyle: 'dashed', managed: true, shownWhen: { prop: 'isCard', is: true } },
        { id: 'cardIcon', kind: 'glyph', glyph: 'plus', parent: 'cardBox', optional: true, managed: true, shownWhen: { prop: 'isCard', is: true } },
        { id: 'cardText', name: 'Card text', kind: 'text', parent: 'cardBox', optional: true, managed: true, align: 'center', typography: 'hint', shownWhen: { all: [{ prop: 'isCard', is: true }, { prop: 'cardText', empty: false }] } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: ['select', 'drag'], labels: { select: 'Select', drag: 'Drag' }, default: 'select', control: 'segmented', dataAttr: true },
        listType: { source: 'literal', type: 'enum', options: ['text', 'picture', 'picture-card', 'picture-circle'], labels: { text: 'Text', picture: 'Picture', 'picture-card': 'Picture card', 'picture-circle': 'Picture circle' }, default: 'text' },
        // The files as cards: the Upload is a wrapping row of the list and its card trigger, the list a row that hugs its cards.
        isCard: {
            source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'listType', is: 'picture-card' }, { prop: 'listType', is: 'picture-circle' }] } },
            node: { key: 'root', field: 'layout', values: { true: 'horizontal', false: 'vertical' } },
            nodes: [
                { key: 'root', field: 'layoutWrap', values: { true: true, false: false } },
                { key: 'listBox', field: 'layout', values: { true: 'horizontal', false: 'vertical' } },
                { key: 'listBox', field: 'widthSizing', values: { true: 'hug', false: 'fill' } },
            ],
        },
        isCircle: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'listType', is: 'picture-circle' } } },
        cardText: { source: 'literal', type: 'string', default: 'Upload', visibleIf: { any: [{ prop: 'listType', is: 'picture-card' }, { prop: 'listType', is: 'picture-circle' }] }, node: { key: 'cardText', field: 'text' } },
        dragText: { source: 'literal', type: 'string', default: 'Click or drag file to this area to upload', visibleIf: { prop: 'type', is: 'drag' }, node: { key: 'dragText', field: 'text' } },
        hint: { source: 'literal', type: 'string', default: 'Support for a single or bulk upload.', visibleIf: { prop: 'type', is: 'drag' }, node: { key: 'hintText', field: 'text' } },
        showUploadList: { source: 'literal', type: 'boolean', default: true },
        // antd's showUploadList as an object: the actions each file shows (the preview on a card only).
        showPreviewIcon: { source: 'literal', type: 'boolean', default: true, visibleIf: { prop: 'showUploadList', is: true } },
        showDownloadIcon: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'showUploadList', is: true } },
        showRemoveIcon: { source: 'literal', type: 'boolean', default: true, visibleIf: { prop: 'showUploadList', is: true } },
        disabled: { source: 'literal', type: 'boolean', default: false },
        multiple: { source: 'literal', type: 'boolean', default: false },
        // antd's directory: pick a folder, take every file in it.
        directory: { source: 'literal', type: 'boolean', default: false },
        // The files the picker and a drop take: `.ext`, MIME types or `type/*`, comma separated; empty takes every file.
        accept: { source: 'literal', type: 'string', default: '' },
        // antd's maxCount: the list keeps the last files picked (0 is no limit).
        maxCount: { source: 'literal', type: 'number', default: 0 },
    },
    slots: [
        { id: 'trigger', name: 'Trigger', description: 'The Button that picks the files', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'selectBox', seed: [{ template: 'button', props: { label: 'Click to Upload', hasIcon: true }, icon: 'upload', follow: { size: 'size' } }], seedOnCreate: true, propagate: { disabled: 'disabled' } },
        {
            id: 'fileList', name: 'File', description: 'The files picked: Upload Items', holds: 'instance', accepts: ['antd-upload-item'], onlyAccepts: true, min: 0, start: 1, showEmpty: false, layout: 'vertical', box: 'listBox',
            seed: [{ template: 'antd-upload-item', follow: { size: 'size' } }],
            propagate: { listType: 'listType', disabled: 'disabled', showPreviewIcon: 'showPreviewIcon', showDownloadIcon: 'showDownloadIcon', showRemoveIcon: 'showRemoveIcon' },
            upload: { area: ['selectBox', 'dragBox', 'cardBox'], multiple: 'multiple', accept: 'accept', maxCount: 'maxCount', directory: 'directory' },
        },
    ],
    tokens: {
        fromSize: ['rootGap', 'listGap', 'dragPadding', 'dragGap', 'radius', 'radiusFull', 'borderWidth', 'dragIconSize', 'cardSize', 'cardIconSize', 'dragTextTypography', 'hintTypography',
            'dragBg', 'border', 'fg', 'fgSecondary', 'dragIconFg', 'border-hover', 'bg-disabled', 'fg-disabled'],
    },
    tokenKinds: {
        rootGap: 'length', listGap: 'length', dragPadding: 'length', dragGap: 'length', radius: 'length', radiusFull: 'length', borderWidth: 'length', dragIconSize: 'length', cardSize: 'length', cardIconSize: 'length',
        dragTextTypography: 'typography', hintTypography: 'typography',
        dragBg: 'color', border: 'color', fg: 'color', fgSecondary: 'color', dragIconFg: 'color', 'border-hover': 'color', 'bg-disabled': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        rootGap: roleLadder(['gap-xs', 'gap-xs', 'gap', 'gap', 'gap-lg']),
        listGap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        // antd's Dragger: 16 inside, the icon 48 over the text, the large radius.
        dragPadding: spaceLadder([8, 12, 16, 20, 24]),
        dragGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        dragIconSize: spaceLadder([24, 32, 48, 48, 56]),
        // The Upload Item's card size, so the trigger card is as big as the files.
        cardSize: spaceLadder([64, 72, 96, 120, 160]),
        cardIconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radiusFull: 'radius-full',
        dragTextTypography: roleLadder(['text-base', 'text-base', 'text-lg', 'text-xl', 'text-xl']),
        hintTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        dragBg: 'bg-subtle',
        border: 'border',
        fg: 'fg',
        fgSecondary: 'fg-tertiary',
        dragIconFg: presetRole('primary', 'solid'),
        'border-hover': presetRole('primary', 'solid'),
        'bg-disabled': 'bg-disabled',
        'fg-disabled': 'fg-disabled',
    },
    persistentStates: {
        isCard: { prop: 'isCard', tokens: { listGap: 'rootGap' }, marker: true },
        isCircle: { prop: 'isCircle', tokens: { radius: 'radiusFull' }, marker: true },
        disabled: { prop: 'disabled', tokens: { dragBg: 'bg-disabled', fg: 'fg-disabled', fgSecondary: 'fg-disabled', dragIconFg: 'fg-disabled' } },
    },
    // antd's Dragger takes the primary border on hover (Play and the export).
    previewStates: { hover: { border: 'border-hover' } },
    statePseudo: { isCard: '[data-is-card]', isCircle: '[data-is-circle]', disabled: ':disabled', hover: ':hover' },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state' }],
    display: {
        root: { gap: 'rootGap' },
        dragBox: { fill: 'dragBg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'dragPadding', paddingY: 'dragPadding', gap: 'dragGap' },
        dragIcon: { fill: 'dragIconFg', size: 'dragIconSize' },
        dragText: { fill: 'fg', typography: 'dragTextTypography' },
        hintText: { fill: 'fgSecondary', typography: 'hintTypography' },
        listBox: { gap: 'listGap' },
        cardBox: { fill: 'dragBg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', size: 'cardSize', gap: 'dragGap' },
        cardIcon: { fill: 'fg', size: 'cardIconSize' },
        cardText: { fill: 'fg', typography: 'hintTypography' },
    },
    events: [],
};
