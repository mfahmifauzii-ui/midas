import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { OK_TYPES } from './popconfirm.js';
import { NOTICE_TYPES, TYPE_ICON_ROLE, typeColour } from './notification.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

/** A footer button's seed: its label and its Variant and Color, at the dialog's Size. */
const buttonSeed = (label, variant, color) => [{ template: 'button', props: { label }, modes: { variant, color }, follow: { size: 'size' } }];

// Dialog (antd Modal structure): a box of a header (the title and a close icon), a body (the description) and a footer (Cancel and OK, antd's okText, cancelText, okType and confirmLoading).
// `type` is antd's Modal.confirm family (info, success, warning, error; none for a plain dialog): its glyph before the title, in the type's colour.
// Size is the five Midas steps (padding, gap, icon, typography). The close and the footer are layers made while their props are on, never hidden.
// Opening and closing it is the Prototype's (Fase 2), not this template's. Ant Design structure only.

/** The close is a quiet icon that darkens on hover (Play and the export only). */
const CLOSE_TOKENS = { colour: 'closeFg', disabledColour: 'closeFg', size: 'closeSize', hoverColour: 'fg' };

const COLOUR = typeColour();

/** @type {TemplateSchema} */
export const DIALOG = {
    id: 'antd-dialog',
    name: 'Dialog',
    primarySlot: 'title',
    sampleProps: { title: 'Dialog title' },
    // A container of its own: no disabled state. Its role is the dialog landmark.
    element: { tag: 'div', attrs: { role: 'dialog' }, blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'icon', kind: 'icon', parent: 'header', optional: true, managed: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'header', optional: true, fill: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        // The close is an icon in a box of its own: the dismiss press takes the box out.
        { id: 'closer', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        { id: 'body', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'description', is: true }, hideWhen: 'loading' },
        // antd's loading: a Skeleton takes the body and the footer.
        { id: 'loadingBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'loading', is: true } },
        { id: 'description', kind: 'text', parent: 'body', optional: true, fill: true, managed: true, typography: 'body', shownWhen: { prop: 'descriptionText', empty: false } },
        // The footer aligns its buttons to the end, the way antd's Modal does.
        { id: 'footer', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'footer', is: true }, hideWhen: 'loading' },
        // The Footer slot: the box its buttons sit in, hugging them, so the gap between them is its own (Size).
        { id: 'footerBox', kind: 'frame', parent: 'footer', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center' },
    ],
    icons: [
        { show: 'iconShown', slot: 'icon', component: 'icon', label: 'Icon', role: TYPE_ICON_ROLE, tokens: { colour: 'icon', disabledColour: 'icon', size: 'iconSize' } },
        { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // 416 on the canvas: the width is the designer's, set once at bind (a node-owned width, like Input's).
    rootWidth: 416,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: NOTICE_TYPES, default: 'none' },
        ...COLOUR.props,
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'iconShown', is: true }, remembered: true },
        title: { source: 'literal', type: 'string', default: 'Dialog title', node: { key: 'title', field: 'text' } },
        closable: { source: 'literal', type: 'boolean', default: true },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        // Escape takes the dialog out (Play: the first open dialog; the export: a key listener). The overlay's own outside click is the Prototype's.
        closeOnEsc: { source: 'literal', type: 'boolean', default: true },
        description: { source: 'literal', type: 'boolean', default: true },
        descriptionText: { source: 'literal', type: 'string', default: 'Dialog content goes here.', node: { key: 'description', field: 'text' }, visibleIf: { prop: 'description', is: true }, remembered: true },
        footer: { source: 'literal', type: 'boolean', default: true },
        loading: { source: 'literal', type: 'boolean', default: false },
        // antd Modal's footer buttons: their texts, the OK button's type and its spinner (confirmLoading).
        okText: { source: 'literal', type: 'string', default: 'OK', visibleIf: { prop: 'footer', is: true } },
        cancelText: { source: 'literal', type: 'string', default: 'Cancel', visibleIf: { prop: 'footer', is: true } },
        okType: { source: 'literal', type: 'enum', options: Object.keys(OK_TYPES), default: 'primary', visibleIf: { prop: 'footer', is: true } },
        confirmLoading: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'footer', is: true } },
    },
    // The footer's Cancel and OK: real Button instances whose text, look and spinner the dialog's props write (`compose`, as Popconfirm's); a press on either takes the
    // dialog out, OK once the host's onConfirm is done.
    slots: [
        { id: 'cancelButton', name: 'Cancel button', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'footerBox', shownWhen: { prop: 'footer', is: true }, seedOnCreate: true, seed: buttonSeed('Cancel', 'outlined', 'default'), compose: { props: { label: 'cancelText' }, press: 'cancel' } },
        { id: 'okButton', name: 'OK button', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'footerBox', shownWhen: { prop: 'footer', is: true }, seedOnCreate: true, seed: buttonSeed('OK', 'solid', 'primary'), compose: { props: { label: 'okText', loading: 'confirmLoading' }, modes: { prop: 'okType', map: OK_TYPES }, press: 'confirm' } },
        { id: 'skeleton', name: 'Skeleton', description: 'The Skeleton shown while loading', holds: 'instance', min: 0, max: 1, accepts: ['antd-skeleton'], onlyAccepts: true, fill: true, layout: 'vertical', parent: 'loadingBox', seed: [{ template: 'antd-skeleton', props: { type: 'paragraph' }, fill: true }] },
    ],
    tokens: {
        fromSize: ['maskBg', 'bg', 'fg', 'fgSecondary', 'closeFg', 'shadow', 'padding', 'paddingY', 'gap', 'radius', 'iconSize', 'closeSize', 'titleTypography', 'bodyTypography', 'bodyIndent', 'bodyIndentOn', ...COLOUR.tokens],
    },
    tokenKinds: {
        ...COLOUR.kinds,
        maskBg: 'color',
        bg: 'color', fg: 'color', fgSecondary: 'color', closeFg: 'color', shadow: 'effect',
        padding: 'length', paddingY: 'length', gap: 'length', radius: 'length', iconSize: 'length', closeSize: 'length',
        titleTypography: 'typography', bodyTypography: 'typography', bodyIndent: 'length', bodyIndentOn: 'length',
    },
    // The metrics are the Size ladder (xs to xl): padding, gap, the close icon and the typography. Font and radius follow the same Midas steps as Card and Alert.
    tokenRoles: {
        ...COLOUR.roles,
        maskBg: 'bg-mask',
        bg: 'bg-elevated',
        fg: 'fg',
        fgSecondary: 'fg',
        closeFg: 'fg-tertiary',
        shadow: 'shadow-float',
        padding: spaceLadder([16, 20, 24, 28, 32]),
        paddingY: spaceLadder([12, 16, 20, 24, 28]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        // The close is as big as the title's font size at each step (title: 14, 14, 16, 20, 20), so it reads as part of the title line.
        // antd indents the content under the title while a type's icon leads it (the icon and its gap).
        bodyIndent: 'padding-none',
        bodyIndentOn: spaceLadder([16, 20, 24, 28, 32]),
        closeSize: roleLadder(['icon-md', 'icon-md', 'icon-lg', 'icon-xl', 'icon-xl']),
        titleTypography: roleLadder(['text-base-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        bodyTypography: roleLadder(['text-sm', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
    },
    persistentStates: { loading: { prop: 'loading', tokens: {}, marker: true }, iconShown: { prop: 'iconShown', marker: true, tokens: { bodyIndent: 'bodyIndentOn' } }, ...COLOUR.states },
    previewStates: {},
    statePseudo: { loading: '[data-loading]', iconShown: '[data-icon-shown]', ...COLOUR.pseudo },
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    // The dialog fades and grows in when it is drawn and fades and shrinks out when dismissed, over the global Motion tokens (opacity and transform only; the canvas is static).
    motion: {
        enter: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', from: { opacity: '0', transform: 'scale(0.9)' } },
        exit: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', to: { opacity: '0', transform: 'scale(0.9)' } },
    },
    dismissKey: { key: 'Escape', prop: 'closeOnEsc' },
    // The export's `open` draws the panel over this mask (modal-export.js).
    modal: { mask: 'maskBg', place: 'center' },
    display: {
        body: { paddingStart: 'bodyIndent' },
        root: { fill: 'bg', radius: 'radius', shadow: 'shadow', paddingX: 'padding', paddingY: 'paddingY', gap: 'gap' },
        header: { gap: 'gap' },
        // The gap between the footer's buttons is the Size step, as the header's is.
        footerBox: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fgSecondary', typography: 'bodyTypography' },
        icon: { size: 'iconSize' },
        close: { size: 'closeSize' },
    },
    events: [],
};
