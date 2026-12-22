import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// FileUpload (WDS FileUpload, structure from Modula): a drop area (a featured upload icon, the main text and the supporting text under it), a hint under it (the error
// takes the hint's place: Error turns the area border and the hint to the danger colour) and the File Cards of the selected files below. Size sets the area's padding and
// gaps; Disabled draws the disabled look. The area takes the brand tint and border on hover (Play and the export). In Play a click on the area picks files and a drop brings
// them (upload.js): Multiple and Accept apply. The export hands the files to
// `onFiles`; the host uploads them and renders the cards. Not built: the label (FormItem's).

/** @type {TemplateSchema} */
export const FILE_UPLOAD = {
    id: 'antd-file-upload',
    name: 'FileUpload',
    primarySlot: 'title',
    sampleProps: { title: 'Click to upload or drag and drop', supportingText: 'SVG, PNG, JPG or GIF (max. 800×400px)' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'areaBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', fill: true },
        { id: 'iconBox', kind: 'frame', parent: 'areaBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'uploadIcon', kind: 'icon', parent: 'iconBox', managed: true, alwaysVisible: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'areaBox', typography: 'title', defaultText: 'Click to upload or drag and drop' },
        { id: 'supporting', name: 'Supporting text', kind: 'text', parent: 'areaBox', optional: true, managed: true, typography: 'supporting', shownWhen: { prop: 'supportingText', empty: false } },
        { id: 'hintText', name: 'Hint', kind: 'text', optional: true, managed: true, fill: true, typography: 'hint', shownWhen: { prop: 'hint', empty: false } },
        { id: 'cardsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [
        { slot: 'uploadIcon', component: 'uploadIconComponent', label: 'Upload icon', role: 'upload', tokens: { colour: 'iconFg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Click to upload or drag and drop', node: { key: 'title', field: 'text' } },
        supportingText: { source: 'literal', type: 'string', default: 'SVG, PNG, JPG or GIF (max. 800×400px)', node: { key: 'supporting', field: 'text' } },
        hint: { source: 'literal', type: 'string', default: '', node: { key: 'hintText', field: 'text' } },
        error: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        multiple: { source: 'literal', type: 'boolean', default: false },
        // The files the picker and a drop take: `.ext`, MIME types or `type/*`, comma separated; empty takes every file.
        accept: { source: 'literal', type: 'string', default: '' },
        uploadIconComponent: { source: 'literal', type: 'iconComponent', default: null },
    },
    slots: [
        // The selected files: File Card instances only; a new FileUpload has none, the Plus row adds one.
        { id: 'files', name: 'File', description: 'The File Cards of the selected files', holds: 'instance', accepts: ['antd-file-card'], onlyAccepts: true, min: 0, showEmpty: false, layout: 'vertical', box: 'cardsBox', seed: [{ template: 'antd-file-card', follow: { size: 'size' } }], upload: { area: 'areaBox', multiple: 'multiple', accept: 'accept' } },
    ],
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'rootGap', 'cardGap', 'radius', 'borderWidth', 'iconSize', 'iconBoxSize', 'iconRadius', 'titleTypography', 'supportingTypography', 'hintTypography',
            'bg', 'border', 'fg', 'fgSecondary', 'iconFg', 'iconBg', 'hintFg', 'bg-hover', 'border-hover', 'bg-disabled', 'fg-disabled', 'border-error', 'fg-error'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', rootGap: 'length', cardGap: 'length', radius: 'length', borderWidth: 'length', iconSize: 'length', iconBoxSize: 'length', iconRadius: 'length',
        titleTypography: 'typography', supportingTypography: 'typography', hintTypography: 'typography',
        bg: 'color', border: 'color', fg: 'color', fgSecondary: 'color', iconFg: 'color', iconBg: 'color', hintFg: 'color', 'bg-hover': 'color', 'border-hover': 'color', 'bg-disabled': 'color', 'fg-disabled': 'color', 'border-error': 'color', 'fg-error': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 20, 24]),
        paddingY: spaceLadder([8, 12, 16, 20, 24]),
        gap: spaceLadder([2, 4, 4, 4, 8]),
        rootGap: roleLadder(['gap-xs', 'gap-xs', 'gap-sm', 'gap', 'gap']),
        cardGap: roleLadder(['gap-xs', 'gap-sm', 'gap-sm', 'gap', 'gap-lg']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        iconBoxSize: spaceLadder([20, 28, 32, 40, 56]),
        iconRadius: 'radius-full',
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        supportingTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-sm', 'text-base']),
        hintTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-sm', 'text-base']),
        bg: 'bg',
        border: 'border',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        iconFg: presetRole('primary', 'solid'),
        iconBg: presetRole('primary', 'subtle'),
        hintFg: 'fg-secondary',
        'bg-hover': presetRole('primary', 'subtle'),
        'border-hover': presetRole('primary', 'solid'),
        'bg-disabled': 'bg-disabled',
        'fg-disabled': 'fg-disabled',
        'border-error': 'error',
        'fg-error': 'error',
    },
    // Disabled draws the disabled look; Error (a marker) turns the area border and the hint to the danger colour. Disabled is declared last, so it wins.
    persistentStates: {
        error: { prop: 'error', marker: true, tokens: { border: 'border-error', hintFg: 'fg-error' } },
        disabled: { prop: 'disabled', tokens: { bg: 'bg-disabled', fg: 'fg-disabled', fgSecondary: 'fg-disabled', iconFg: 'fg-disabled' } },
    },
    // Hover (Play and the export only): the brand tint and border.
    previewStates: { hover: { bg: 'bg-hover', border: 'border-hover' } },
    statePseudo: { disabled: ':disabled', error: '[data-error]', hover: ':hover' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'rootGap' },
        areaBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        iconBox: { fill: 'iconBg', radius: 'iconRadius', size: 'iconBoxSize' },
        uploadIcon: { size: 'iconSize' },
        title: { fill: 'fg', typography: 'titleTypography' },
        supporting: { fill: 'fgSecondary', typography: 'supportingTypography' },
        hintText: { fill: 'hintFg', typography: 'hintTypography' },
        cardsBox: { gap: 'cardGap' },
    },
    events: [],
};
