import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Drawer (Modula WDS drawer; antd Drawer structure): a side panel of a header (the title and a close icon), a body (a content slot: anything) and a footer (Buttons in a slot).
// Size is the five Midas steps (padding, gap, icon, typography). The close and the footer are layers made while their props are on, never hidden. The panel is 400 wide
// (Modula's md); the Width prop sets 320, 400 or 480, the height of a top or bottom panel (placement). Opening and closing it, its backdrop and a click outside are the overlay's (Prototype); Escape is `closeOnEsc`
// (`dismissKey`), as the Dialog's. It slides in from the right over the Motion tokens.

/** The close is a quiet icon that darkens on hover (Play and the export only). */
const CLOSE_TOKENS = { colour: 'closeFg', disabledColour: 'closeFg', size: 'closeSize', hoverColour: 'fg' };

/** The panel sizes of the Width prop, written only while the placement is one of `sides`. */
const bySide = sides => Object.fromEntries(Object.entries({ sm: 320, md: 400, lg: 480 }).map(([step, px]) => [step, { prop: 'placement', values: Object.fromEntries(sides.map(side => [side, px])) }]));

/** Off the edge the panel sits against: where it slides in from and leaves to. */
const OFF_EDGE = { left: { transform: 'translateX(-100%)' }, top: { transform: 'translateY(-100%)' }, bottom: { transform: 'translateY(100%)' } };

/** @type {TemplateSchema} */
export const DRAWER = {
    id: 'antd-drawer',
    name: 'Drawer',
    primarySlot: 'title',
    sampleProps: { title: 'Drawer title' },
    // A container of its own: the dialog landmark, no disabled state.
    element: { tag: 'div', attrs: { role: 'dialog' }, blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'header', optional: true, fill: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        // The close is an icon in a box of its own: the dismiss press takes the box out.
        { id: 'closer', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        // The body fills the room between the header and the footer.
        { id: 'bodyBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, hideWhen: 'loading' },
        // antd's loading: a Skeleton takes the body's place.
        { id: 'loadingBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'loading', is: true } },
        { id: 'footer', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'footer', is: true } },
        { id: 'footerBox', kind: 'frame', parent: 'footer', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center' },
    ],
    icons: [
        { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // 400 on the canvas at bind (Modula's md panel); the width prop sets 320, 400 or 480 after that.
    rootWidth: 400,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Drawer title', node: { key: 'title', field: 'text' } },
        // Modula's panel size: small 320, medium 400, large 480. It is the root's width beside a side edge and its height against the top or bottom edge (antd's size);
        // the other side is the node's own, so the designer sets a top panel's width.
        width: {
            source: 'literal', type: 'enum', options: ['sm', 'md', 'lg'], labels: { sm: 'Small', md: 'Medium', lg: 'Large' }, default: 'md', control: 'segmented',
            // At the top or bottom the width is the node's on the canvas and spans the container in the export (antd's top and bottom drawers are the window's width).
            node: { key: 'root', field: 'width', values: bySide(['left', 'right']), fillWhenNone: true },
            nodes: [{ key: 'root', field: 'height', values: bySide(['top', 'bottom']) }],
        },
        // antd's placement: the edge of the window the panel sits against, slides in from and leaves to (the overlay's frame places it; the root says the side).
        placement: { source: 'literal', type: 'enum', options: ['right', 'left', 'top', 'bottom'], labels: { right: 'Right', left: 'Left', top: 'Top', bottom: 'Bottom' }, default: 'right', dataAttr: true },
        // The side the panel is at, as markers: each casts antd's shadow away from its own edge.
        atLeft: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'placement', is: 'left' } } },
        atTop: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'placement', is: 'top' } } },
        atBottom: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'placement', is: 'bottom' } } },
        closable: { source: 'literal', type: 'boolean', default: true },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        closeOnEsc: { source: 'literal', type: 'boolean', default: true },
        footer: { source: 'literal', type: 'boolean', default: true },
        loading: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        { id: 'body', name: 'Body', description: 'The content of the drawer: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'bodyBox' },
        { id: 'footerContent', name: 'Footer', description: 'Buttons at the end of the footer', holds: 'instance', min: 0, max: 2, accepts: ['button'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', box: 'footerBox', seed: [{ template: 'button', props: { label: 'OK' }, follow: { size: 'size' } }] },
        { id: 'skeleton', name: 'Skeleton', description: 'The Skeleton shown while loading', holds: 'instance', min: 0, max: 1, accepts: ['antd-skeleton'], onlyAccepts: true, fill: true, layout: 'vertical', parent: 'loadingBox', seed: [{ template: 'antd-skeleton', props: { type: 'paragraph' }, fill: true }] },
    ],
    tokens: {
        fromSize: ['maskBg', 'bg', 'fg', 'fgSecondary', 'closeFg', 'border', 'borderWidth', 'shadow', 'shadowLeft', 'shadowTop', 'shadowBottom', 'padding', 'gap', 'closeSize', 'titleTypography'],
    },
    tokenKinds: {
        maskBg: 'color',
        bg: 'color', fg: 'color', fgSecondary: 'color', closeFg: 'color', border: 'color', shadow: 'effect', shadowLeft: 'effect', shadowTop: 'effect', shadowBottom: 'effect',
        borderWidth: 'length', padding: 'length', gap: 'length', closeSize: 'length',
        titleTypography: 'typography',
    },
    // Modula: header padding 24, section gap 8 at md (the gap grows with Size). Square corners: the panel sits against the window edge.
    tokenRoles: {
        maskBg: 'bg-mask',
        bg: 'bg-elevated',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        closeFg: 'fg-tertiary',
        border: 'border-secondary',
        borderWidth: 'border-width',
        // antd's drawer shadows, cast away from the edge the panel sits at (boxShadowDrawerRight by default, Left, Up for the top, Down for the bottom).
        shadow: 'shadow-drawer-right',
        shadowLeft: 'shadow-drawer-left',
        shadowTop: 'shadow-drawer-up',
        shadowBottom: 'shadow-drawer-down',
        padding: spaceLadder([12, 16, 24, 28, 32]),
        gap: spaceLadder([4, 6, 8, 10, 10]),
        closeSize: roleLadder(['icon-md', 'icon-md', 'icon-lg', 'icon-xl', 'icon-xl']),
        titleTypography: roleLadder(['text-base-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
    },
    persistentStates: {
        loading: { prop: 'loading', tokens: {}, marker: true },
        atLeft: { prop: 'atLeft', tokens: { shadow: 'shadowLeft' }, marker: true },
        atTop: { prop: 'atTop', tokens: { shadow: 'shadowTop' }, marker: true },
        atBottom: { prop: 'atBottom', tokens: { shadow: 'shadowBottom' }, marker: true },
    },
    previewStates: {},
    statePseudo: { loading: '[data-loading]', atLeft: '[data-at-left]', atTop: '[data-at-top]', atBottom: '[data-at-bottom]' },
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    // The panel slides in from its edge (the right by default) and out again when dismissed, over the global Motion tokens (transform only; the canvas is static).
    motion: {
        enter: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', from: { transform: 'translateX(100%)' }, by: { prop: 'placement', from: OFF_EDGE } },
        exit: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', to: { transform: 'translateX(100%)' }, by: { prop: 'placement', to: OFF_EDGE } },
    },
    dismissKey: { key: 'Escape', prop: 'closeOnEsc' },
    // The export's `open` draws the panel over this mask (modal-export.js).
    modal: { mask: 'maskBg', place: 'side' },
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', shadow: 'shadow', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        header: { gap: 'gap' },
        footerBox: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        close: { size: 'closeSize' },
    },
    events: [],
};
