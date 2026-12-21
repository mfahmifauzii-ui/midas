import { CLOSE_TOKENS } from './alert.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// File Card (WDS file card, structure from Modula): one selected file in a FileUpload's list. A row with the file icon, a column (the name, the size, and a Progress
// bar while it uploads) and a remove icon at the end. Status (default | error) is the border and icon colour; Size sets the padding, gaps and text styles. The remove
// icon dismisses the card in Play. Not built: the view action, the uploaded check (Modula's uploaded card has none either: it is the default card).

/** @type {TemplateSchema} */
export const FILE_CARD = {
    id: 'antd-file-card',
    name: 'File Card',
    primarySlot: 'fileName',
    sampleProps: { fileName: 'document.pdf', fileSize: '200 KB' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'fileIcon', kind: 'icon', managed: true, alwaysVisible: true },
        // The name over the size and the progress bar: one column that fills the row, so the remove icon sits at its end.
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'fileName', name: 'Name', kind: 'text', parent: 'textBox', typography: 'name', defaultText: 'document.pdf' },
        { id: 'fileSizeText', name: 'Size', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'sizeText', shownWhen: { prop: 'fileSize', empty: false } },
        { id: 'closer', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'removable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
    ],
    icons: [
        { slot: 'fileIcon', component: 'fileIconComponent', label: 'File icon', role: 'file', tokens: { colour: 'iconFg', disabledColour: 'iconFg', size: 'iconSize' } },
        { show: 'removable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error'], defaultMode: 'default' },
        fileName: { source: 'literal', type: 'string', default: 'document.pdf', node: { key: 'fileName', field: 'text' } },
        fileSize: { source: 'literal', type: 'string', default: '200 KB', node: { key: 'fileSizeText', field: 'text' } },
        // Uploading shows a Progress bar under the size.
        uploading: { source: 'literal', type: 'boolean', default: false },
        removable: { source: 'literal', type: 'boolean', default: true },
        fileIconComponent: { source: 'literal', type: 'iconComponent', default: null },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'removable', is: true }, remembered: true },
    },
    slots: [
        { id: 'progress', name: 'Progress', description: 'The bar shown while the file uploads', holds: 'instance', accepts: ['antd-progress'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', parent: 'textBox', shownWhen: { prop: 'uploading', is: true }, seed: [{ template: 'antd-progress', follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'textGap', 'radius', 'borderWidth', 'iconSize', 'closeSize', 'nameTypography', 'sizeTextTypography', 'bg', 'fg', 'fgSecondary', 'fg-disabled'],
        fromStatus: ['border', 'iconFg'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', textGap: 'length', radius: 'length', borderWidth: 'length', iconSize: 'length', closeSize: 'length',
        nameTypography: 'typography', sizeTextTypography: 'typography', bg: 'color', fg: 'color', fgSecondary: 'color', 'fg-disabled': 'color', border: 'color', iconFg: 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 20]),
        paddingY: spaceLadder([8, 12, 12, 16, 16]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        closeSize: spaceLadder([10, 12, 12, 14, 16]),
        nameTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong']),
        sizeTextTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        bg: 'bg',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        'fg-disabled': 'fg-disabled',
        border: { default: 'border', error: 'error' },
        iconFg: { default: 'fg-secondary', error: 'error' },
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        textBox: { gap: 'textGap' },
        fileName: { fill: 'fg', typography: 'nameTypography' },
        fileSizeText: { fill: 'fgSecondary', typography: 'sizeTextTypography' },
        fileIcon: { size: 'iconSize' },
        close: { size: 'closeSize' },
    },
    events: [],
};
