import { ICON_DEFS, ICON_DISPLAY, ICON_END, ICON_PART_DISPLAY, ICON_PROPS, ICON_START, ICON_TOKENS } from './icon-slots.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

/** @type {TemplateSchema} */
export const BUTTON = {
    id: 'button',
    name: 'Button',
    // The primary text part: the label is what a fresh Button shows and what its label prop edits.
    primarySlot: 'label',
    // The element the component is written as. `disabledState` is the persistent state that disables it; `blockClickProps` stop onClick.
    element: { tag: 'button', attrs: { type: 'button' }, disabledState: 'disabled', blockClickProps: ['disabled', 'loading'], typeProp: 'htmlType', link: true, autoSpace: 'label' },
    anatomy: [
        ICON_START,
        { id: 'label', kind: 'text', typography: 'label' },
        ICON_END,
    ],
    // The managed icon slots (see icon-slots.js).
    icons: ICON_DEFS,
    // The focus outline: its width is the outline-width token (it counts the border) and it is drawn with no gap from
    // the border's inner edge; outline-color stays transparent at rest, outline-color-active shows it on interaction. The click wave is configured by interaction.
    outline: { offset: 0 },
    interaction: { focus: 'outline', wave: true },
    props: {
        variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'dashed', 'solid', 'filled', 'text', 'link'], styles: { dashed: { borderStyle: 'dashed' } } },
        color: { source: 'variable', collection: 'Color', modes: ['default', 'primary', 'danger'] },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // `node` is the node field the prop writes (see display.js NODE_FIELDS).
        label: { source: 'literal', type: 'string', default: 'Button', node: { key: 'label', field: 'text' } },
        ...ICON_PROPS,
        loading: { source: 'literal', type: 'boolean', default: false, exclusiveWith: 'disabled', clearsPreview: true, node: { key: 'root', field: 'opacity' } },
        disabled: { source: 'literal', type: 'boolean', default: false, exclusiveWith: 'loading', clearsPreview: true },
        // antd's htmlType: a submit button runs the rules of the FormItems around it first.
        htmlType: { source: 'literal', type: 'enum', options: ['button', 'submit'], default: 'button' },
        // antd's shape: round is a pill (the full radius, half the height across), circle at least as wide as it is tall with no padding across.
        shape: { source: 'literal', type: 'enum', options: ['default', 'circle', 'round'], default: 'default' },
        isRound: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'shape', is: 'round' } } },
        isCircle: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'shape', is: 'circle' } } },
        // antd's ghost: no background, the text and the border in the Color's ghost colour (white for default, as on a dark backdrop).
        ghost: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'labelTypography', 'paddingX', 'paddingY', 'gap', 'radius', 'iconSize', 'borderWidth', 'outlineWidth', 'radiusRound', 'paddingXRound', 'paddingXNone', 'minWidth'],
        fromVariant: ['bg', 'fg', 'border', 'bg-hover', 'fg-hover', 'border-hover', 'bg-active', 'fg-active', 'border-active', 'bg-disabled', 'fg-disabled', 'outline-color', 'outline-color-active', 'wave-color', 'ghost-bg', 'ghost-fg', 'ghost-border', 'ghost-fg-hover', 'ghost-fg-active', 'border-disabled', 'shadow', 'shadow-off'],
        fromColor: [
            'color', 'color-hover', 'color-active', 'color-border', 'color-border-hover', 'color-border-active',
            'color-bg', 'color-bg-hover', 'color-bg-active', 'color-text', 'color-text-hover', 'color-text-active',
            'color-text-bg-hover', 'color-text-bg-active', 'color-solid', 'color-solid-hover', 'color-solid-active', 'color-solid-text', 'color-outline', 'color-ghost', 'color-shadow',
        ],
    },
    // The kind of value each token holds: `length` is a number in px, `ratio` a unitless number, `color` a CSS colour string.
    tokenKinds: {
        height: 'length', labelTypography: 'typography', paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', iconSize: 'length', borderWidth: 'length', outlineWidth: 'length',
        radiusRound: 'length', paddingXRound: 'length', paddingXNone: 'length', minWidth: 'length', 'ghost-bg': 'color', 'ghost-fg': 'color', 'ghost-border': 'color', 'ghost-fg-hover': 'color', 'ghost-fg-active': 'color', 'color-ghost': 'color', 'border-disabled': 'color', shadow: 'effect', 'shadow-off': 'effect', 'color-shadow': 'effect',
        bg: 'color', fg: 'color', border: 'color', 'bg-hover': 'color', 'fg-hover': 'color', 'border-hover': 'color', 'bg-active': 'color', 'fg-active': 'color', 'border-active': 'color',
        'bg-disabled': 'color', 'fg-disabled': 'color', 'outline-color': 'color', 'outline-color-active': 'color', 'wave-color': 'color',
        color: 'color', 'color-hover': 'color', 'color-active': 'color', 'color-border': 'color', 'color-border-hover': 'color', 'color-border-active': 'color',
        'color-bg': 'color', 'color-bg-hover': 'color', 'color-bg-active': 'color', 'color-text': 'color', 'color-text-hover': 'color', 'color-text-active': 'color',
        'color-text-bg-hover': 'color', 'color-text-bg-active': 'color', 'color-solid': 'color', 'color-solid-hover': 'color', 'color-solid-active': 'color', 'color-solid-text': 'color', 'color-outline': 'color',
    },
    // Which base role each token fills, per dimension mode (matched case-insensitively, `default` is the fallback).
    // A value with a slash is another token variable of this template, followed through the bound collection.
    tokenRoles: {
        height: { xs: 'height-xs', sm: 'height-sm', md: 'height', lg: 'height-lg', xl: 'height-xl', default: 'height' },
        labelTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        paddingX: { xs: 'padding-x-xs', sm: 'padding-x-sm', md: 'button-padding-x-md', lg: 'button-padding-x-lg', xl: 'button-padding-x-xl', default: 'button-padding-x-md' },
        paddingY: { xs: 'padding-y-xs', sm: 'padding-y-sm', md: 'button-padding-y-md', lg: 'button-padding-y-lg', xl: 'button-padding-y-xl', default: 'button-padding-y-md' },
        gap: { xs: 'gap-xs', sm: 'gap-sm', md: 'gap', lg: 'gap-lg', xl: 'gap-xl', default: 'gap' },
        radius: { xs: 'radius-xs', sm: 'radius-sm', md: 'radius', lg: 'radius-lg', xl: 'radius-xl', default: 'radius' },
        iconSize: { xs: 'icon-xs', sm: 'icon-sm', md: 'icon-md', lg: 'icon-lg', xl: 'icon-xl', default: 'icon-md' },
        borderWidth: 'border-width',
        outlineWidth: 'outline-width',
        // The shapes: round and circle take the full radius; round is half the height across (antd's controlHeight / 2); circle has no padding across and the height
        // as its least width (antd's minWidth controlHeight). A Button has no least width otherwise.
        radiusRound: 'radius-full', paddingXRound: { xs: 'space-8', sm: 'space-12', md: 'space-16', lg: 'space-20', xl: 'space-24', default: 'space-16' },
        paddingXNone: 'space-0', minWidth: 'space-0',
        // Ghost: clear, and the text and border in the Color's ghost colour (a link or text button keeps its own text colour and no border).
        'ghost-bg': 'transparent',
        'ghost-fg': { outlined: './color-ghost', dashed: './color-ghost', solid: './color-ghost', filled: './color-ghost', text: './color-text', link: './color-text', default: './color-ghost' },
        'ghost-border': { outlined: './color-ghost', dashed: './color-ghost', solid: './color-ghost', filled: './color-ghost', text: 'transparent', link: 'transparent', default: './color-ghost' },
        // antd's ghost hover and press: the text and the border take the Color's hover and press colours (the primary's for default), the fill stays clear.
        'ghost-fg-hover': { outlined: './color-border-hover', dashed: './color-border-hover', solid: './color-border-hover', filled: './color-border-hover', text: './color-text-hover', link: './color-text-hover', default: './color-border-hover' },
        'ghost-fg-active': { outlined: './color-border-active', dashed: './color-border-active', solid: './color-border-active', filled: './color-border-active', text: './color-text-active', link: './color-text-active', default: './color-border-active' },
        bg: { outlined: 'bg', dashed: 'bg', solid: './color-solid', filled: './color-bg', text: 'transparent', link: 'transparent', default: 'bg' },
        fg: { outlined: './color-text', dashed: './color-text', solid: './color-solid-text', filled: './color', text: './color-text', link: './color-text', default: './color-text' },
        border: { outlined: './color-border', dashed: './color-border', solid: 'transparent', filled: 'transparent', text: 'transparent', link: 'transparent', default: './color-border' },
        'bg-hover': { outlined: 'bg', dashed: 'bg', solid: './color-solid-hover', filled: './color-bg-hover', text: './color-text-bg-hover', link: 'transparent', default: 'bg' },
        'fg-hover': { outlined: './color-hover', dashed: './color-hover', solid: './color-solid-text', filled: './color', text: './color-text-hover', link: './color-hover', default: './color-hover' },
        'border-hover': { outlined: './color-border-hover', dashed: './color-border-hover', solid: 'transparent', filled: 'transparent', text: 'transparent', link: 'transparent', default: './color-border-hover' },
        'bg-active': { outlined: 'bg', dashed: 'bg', solid: './color-solid-active', filled: './color-bg-active', text: './color-text-bg-active', link: 'transparent', default: 'bg' },
        'fg-active': { outlined: './color-active', dashed: './color-active', solid: './color-solid-text', filled: './color', text: './color-text-active', link: './color-active', default: './color-active' },
        'border-active': { outlined: './color-border-active', dashed: './color-border-active', solid: 'transparent', filled: 'transparent', text: 'transparent', link: 'transparent', default: './color-border-active' },
        'bg-disabled': { text: 'transparent', link: 'transparent', default: 'bg-disabled' },
        // antd's disabled border is the neutral one for every bordered or filled variant.
        'border-disabled': { text: 'transparent', link: 'transparent', default: 'border' },
        // antd's resting shadow: solid, outlined and dashed cast their Color's; disabled and ghost cast none.
        shadow: { outlined: './color-shadow', dashed: './color-shadow', solid: './color-shadow', default: 'shadow-none' },
        'shadow-off': 'shadow-none',
        'color-shadow': { default: 'shadow-button-default', primary: 'shadow-button-primary', danger: 'shadow-button-danger' },
        'fg-disabled': 'fg-disabled', 'outline-color': 'outline-transparent', 'outline-color-active': './color-outline', 'wave-color': { outlined: './color-border', dashed: './color-border', solid: './bg', filled: './fg', text: './fg', link: './fg', default: './color-border' },
        color: { default: 'text', primary: 'brand', danger: 'danger' },
        'color-hover': { default: 'brand-hover', primary: 'brand-hover', danger: 'danger-hover' },
        'color-active': { default: 'brand-active', primary: 'brand-active', danger: 'danger-active' },
        'color-border': { default: 'border', primary: 'brand', danger: 'danger' },
        'color-border-hover': { default: 'brand-hover', primary: 'brand-hover', danger: 'danger-hover' },
        'color-border-active': { default: 'brand-active', primary: 'brand-active', danger: 'danger-active' },
        'color-bg': { default: 'fill-tertiary', primary: 'brand-bg', danger: 'danger-bg' },
        'color-bg-hover': { default: 'fill-secondary', primary: 'brand-bg-hover', danger: 'danger-bg-hover' },
        'color-bg-active': { default: 'fill', primary: 'preset-primary-border', danger: 'preset-danger-border' },
        'color-text': { default: 'text', primary: 'brand', danger: 'danger' },
        'color-text-hover': { default: 'text', primary: 'brand-hover', danger: 'danger-hover' },
        'color-text-active': { default: 'text', primary: 'brand-active', danger: 'danger-active' },
        'color-text-bg-hover': { default: 'fill-tertiary', primary: 'brand-bg-hover', danger: 'danger-bg-hover' },
        'color-text-bg-active': { default: 'fill', primary: 'preset-primary-border', danger: 'preset-danger-border' },
        'color-solid': { default: 'text', primary: 'brand', danger: 'danger' },
        'color-solid-hover': { default: 'solid-hover', primary: 'brand-hover', danger: 'danger-hover' },
        'color-solid-active': { default: 'solid-active', primary: 'brand-active', danger: 'danger-active' },
        'color-solid-text': 'solid-text',
        'color-outline': { default: 'outline', primary: 'outline', danger: 'danger-outline' },
        'color-ghost': { default: 'bg', primary: 'brand', danger: 'danger' },
    },
    // The parts the canvas draws: the spinner is an arc node before the label, shown while `loading` is set.
    parts: [
        // While loading, the spinner takes the start icon's place: the start icon is not drawn (see replacedSlotsOf).
        { id: 'spinner', kind: 'frame', tokens: ICON_TOKENS, shownWhen: { prop: 'loading', is: true }, spin: true, side: 'iconPlacement', arc: { size: 14, start: -90, sweep: 25, ratio: 75, width: 1.5 } },
    ],
    // antd: the pointer, not-allowed while disabled, the default while loading.
    cursor: [{ value: 'pointer' }, { when: 'disabled', value: 'not-allowed' }, { when: 'loading', value: 'default' }],
    // What Play draws without a node, and why. The static end state of each is on the canvas through the props and states above.
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
        { id: 'active', reason: 'pointer press; the canvas shows the rest state and the Preview panel shows active' },
        { id: 'focus-ring', reason: 'keyboard focus ring follows focus; the canvas shows the rest state' },
        { id: 'wave', reason: 'click wave is an animation on click; the canvas has no click' },
        { id: 'spin', reason: 'the spinner turns while loading: an animation, so the canvas draws the spinner at rest' },
        { id: 'loading-click', reason: 'a loading Button fires no click and draws no wave: a click is an interaction the canvas does not have' },
    ],
    // Persistent: stored on the instance and drawn on the canvas. `tokens` says which base token the state replaces.
    persistentStates: {
        isRound: { prop: 'isRound', tokens: { radius: 'radiusRound', paddingX: 'paddingXRound' }, marker: true },
        isCircle: { prop: 'isCircle', tokens: { radius: 'radiusRound', paddingX: 'paddingXNone', minWidth: 'height' }, marker: true },
        // Ghost: hover and press keep the fill clear and recolour the text and the border (`previews`, Play and the export).
        ghost: {
            prop: 'ghost', tokens: { bg: 'ghost-bg', fg: 'ghost-fg', border: 'ghost-border', shadow: 'shadow-off' }, marker: true,
            previews: { hover: { fg: 'ghost-fg-hover', border: 'ghost-fg-hover' }, active: { fg: 'ghost-fg-active', border: 'ghost-fg-active' } },
        },
        // Declared last, so it wins a token another state changes.
        disabled: { prop: 'disabled', tokens: { bg: 'bg-disabled', fg: 'fg-disabled', border: 'border-disabled', shadow: 'shadow-off' } },
    },
    // Preview only: studio-side, colours only. Never written to the document.
    previewStates: {
        hover: { bg: 'bg-hover', fg: 'fg-hover', border: 'border-hover' },
        active: { bg: 'bg-active', fg: 'fg-active', border: 'border-active' },
        focus: { 'outline-color': 'outline-color-active' },
    },
    // The CSS pseudo-class each state is written as.
    statePseudo: { isRound: '[data-is-round]', isCircle: '[data-is-circle]', ghost: '[data-ghost]', disabled: ':disabled', hover: ':hover', active: ':active', focus: ':focus-visible' },
    // The cross-axis alignment of the root: the label and the icon slots share one centre line, and the height is the Size token.
    // Padding excludes the 1px border (antd's lineWidth is subtracted in the token), and the root is border-box, so the box is exactly `height`.
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    // Which token drives which property of which node (root, or an anatomy slot). Literal props write their node field (see props).
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', height: 'height', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap', minWidth: 'minWidth', shadow: 'shadow' },
        label: { fill: 'fg', typography: 'labelTypography' },
        ...ICON_DISPLAY,
        spinner: ICON_PART_DISPLAY,
    },
    events: [
        { name: 'onClick', exposeAsTrigger: true },
        { name: 'onHover', exposeAsTrigger: true },
        { name: 'onFocus', exposeAsTrigger: false },
        { name: 'onBlur', exposeAsTrigger: false },
    ],
};
