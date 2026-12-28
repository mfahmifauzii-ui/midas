import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

/**
 * antd's Switch has two sizes, small and default. Midas's Size has five (xs to xl): xs and sm take the small track, md, lg and xl the default one.
 * @param {string} small the role at the small sizes
 * @param {string} big the role at the default and larger sizes
 */
const twoSizes = (small, big) => ({ xs: small, sm: small, md: big, lg: big, xl: big, default: big });

// Switch: a track and, inside it, a handle. The root is the track (fill, radius, a fixed height and width, padding); the handle is a container of the anatomy (a
// group frame with its own fill, radius and size). Checked moves the handle to the end of the track (the root's alignment is written by the prop) and swaps the
// track colour; Disabled dims it as Loading does. There is no border. Size is the antd small | default. Structure follows Ant Design
// (components/switch: checked, disabled, size); every value is a token.

/** The accent colour of a Color mode: default is the text colour, primary the brand colour, danger the error colour (Button's Color roles). */
const ACCENT = { default: 'text', primary: 'brand', danger: 'danger' };

/** The accent's hover, per Color mode. */
const ACCENT_HOVER = { default: 'solid-hover', primary: 'brand-hover', danger: 'danger-hover' };

/** @type {TemplateSchema} */
export const SWITCH = {
    id: 'switch',
    name: 'Switch',
    // The primary text part: the checked children a fresh instance shows.
    primarySlot: 'checkedChildren',
    isControl: true,
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { tag: 'button', attrs: { type: 'button', role: 'switch', tabindex: '0' }, disabledState: 'disabled', blockClickProps: ['loading'], dimmedBy: ['disabled'] },
    anatomy: [
        { id: 'innerOn', kind: 'frame', layout: 'horizontal', managed: true, shownWhen: { all: [{ prop: 'checked', is: true }, { prop: 'checkedKind', is: 'text' }, { prop: 'checkedChildren', empty: false }] } },
        { id: 'checkedChildren', kind: 'text', optional: true, managed: true, parent: 'innerOn', typography: 'text', shownWhen: { all: [{ prop: 'checked', is: true }, { prop: 'checkedKind', is: 'text' }, { prop: 'checkedChildren', empty: false }] } },
        { id: 'checkedIcon', kind: 'icon', optional: true, managed: true },
        { id: 'handle', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'innerOff', kind: 'frame', layout: 'horizontal', managed: true, shownWhen: { all: [{ prop: 'checked', is: false }, { prop: 'uncheckedKind', is: 'text' }, { prop: 'uncheckedChildren', empty: false }] } },
        { id: 'uncheckedChildren', kind: 'text', optional: true, managed: true, parent: 'innerOff', typography: 'text', shownWhen: { all: [{ prop: 'checked', is: false }, { prop: 'uncheckedKind', is: 'text' }, { prop: 'uncheckedChildren', empty: false }] } },
        { id: 'uncheckedIcon', kind: 'icon', optional: true, managed: true },
    ],
    // Checked and unchecked children: a text slot or a managed icon slot per state (antd allows an icon
    // as children). The kind picks which shows; text and icon are remembered per side, so nothing is
    // lost on toggle or kind switch. The state gates the icon because a switch has no has-switch to do it.
    icons: [
        { show: 'checked', placement: 'checkedKind', slot: 'checkedIcon', component: 'checkedIcon', label: 'Checked icon', tokens: { colour: 'handle-bg', disabledColour: 'handle-bg', size: 'iconSize' } },
        { show: { prop: 'checked', is: false }, placement: 'uncheckedKind', slot: 'uncheckedIcon', component: 'uncheckedIcon', label: 'Unchecked icon', tokens: { colour: 'handle-bg', disabledColour: 'handle-bg', size: 'iconSize' } },
    ],
    // The parts the canvas draws: the spinner is an arc node inside the handle, shown while `loading` is set.
    parts: [
        { id: 'spinner', kind: 'frame', parent: 'handle', tokens: { size: 'iconSize', colour: 'spin-fg', disabledColour: 'spin-fg' }, shownWhen: { prop: 'loading', is: true }, spin: true, arc: { size: 12, start: -90, sweep: 25, ratio: 75, width: 1.5 } },
    ],
    // The handle sits at the start of the track and is centred across it; checked moves it to the end.
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        // The colours, as Button's Color collection holds its own: only the checked track follows the mode (default is the text colour, primary the brand colour,
        // danger the error colour). A new instance takes primary. The Size collection holds sizes, typography and the handle shadow (the same in every size).
        color: { source: 'variable', collection: 'Color', modes: ['default', 'primary', 'danger'], defaultMode: 'primary' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // Checked writes the root's alignment: on puts the handle at the end of the track, off at the start.
        checked: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'primaryAlign' } },
        // Loading dims the root and blocks clicks (the spinner shows); exclusive with Disabled, like Button.
        loading: { source: 'literal', type: 'boolean', default: false, exclusiveWith: 'disabled', clearsPreview: true },
        disabled: { source: 'literal', type: 'boolean', default: false, exclusiveWith: 'loading' },
        // The root's opacity while loading or disabled (antd).
        dimmed: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'loading', is: true }, { prop: 'disabled', is: true }] } }, node: { key: 'root', field: 'opacity' } },
        checkedDisabled: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'checked', is: true }, { prop: 'disabled', is: true }] } } },
        // Children per state (antd): a Text|Icon kind (segmented, remembered) plus the text and the icon
        // (both remembered, so toggling the state or the kind loses nothing).
        checkedKind: { source: 'literal', type: 'enum', options: ['text', 'icon'], default: 'text', control: 'segmented', slots: { icon: 'checkedIcon' } },
        checkedChildren: { source: 'literal', type: 'string', default: '', node: { key: 'checkedChildren', field: 'text' }, remembered: true, visibleIf: { prop: 'checkedKind', is: 'text' } },
        checkedIcon: { source: 'literal', type: 'iconComponent', default: null, remembered: true, visibleIf: { prop: 'checkedKind', is: 'icon' } },
        uncheckedKind: { source: 'literal', type: 'enum', options: ['text', 'icon'], default: 'text', control: 'segmented', slots: { icon: 'uncheckedIcon' } },
        uncheckedChildren: { source: 'literal', type: 'string', default: '', node: { key: 'uncheckedChildren', field: 'text' }, remembered: true, visibleIf: { prop: 'uncheckedKind', is: 'text' } },
        uncheckedIcon: { source: 'literal', type: 'iconComponent', default: null, remembered: true, visibleIf: { prop: 'uncheckedKind', is: 'icon' } },
    },
    tokens: {
        fromColor: ['track-bg', 'track-bg-checked', 'track-bg-checked-hover', 'track-bg-hover', 'track-bg-focus', 'handle-bg', 'wave-color', 'spin-fg', 'spin-fg-checked'],
        fromSize: ['trackHeight', 'trackWidth', 'trackPadding', 'handleSize', 'radiusFull', 'iconSize', 'textTypography', 'innerPadNear', 'innerPadFar', 'handle-shadow', 'handle-shadow-off'],
    },
    tokenKinds: {
        trackHeight: 'length', trackWidth: 'length', trackPadding: 'length', handleSize: 'length', radiusFull: 'length', iconSize: 'length', textTypography: 'typography', innerPadNear: 'length', innerPadFar: 'length',
        'track-bg': 'color', 'track-bg-checked': 'color', 'track-bg-checked-hover': 'color', 'track-bg-hover': 'color', 'track-bg-focus': 'color', 'handle-bg': 'color', 'handle-shadow': 'effect', 'handle-shadow-off': 'effect', 'wave-color': 'color', 'spin-fg': 'color', 'spin-fg-checked': 'color',
    },
    tokenRoles: {
        trackHeight: twoSizes('switch-height-sm', 'switch-height'),
        trackWidth: twoSizes('switch-min-width-sm', 'switch-min-width'),
        trackPadding: 'switch-padding',
        handleSize: twoSizes('switch-handle-sm', 'switch-handle'),
        radiusFull: 'radius-full',
        iconSize: twoSizes('icon-sm', 'icon-md'),
        textTypography: 'text-xs',
        innerPadNear: 'switch-inner-pad-near',
        innerPadFar: twoSizes('switch-inner-pad-far-sm', 'switch-inner-pad-far'),
        'track-bg': 'track-off', 'track-bg-checked': ACCENT, 'track-bg-checked-hover': ACCENT_HOVER, 'track-bg-hover': 'track-off-hover', 'track-bg-focus': 'track-off-hover', 'handle-bg': 'solid-text', 'handle-shadow': 'shadow-handle', 'handle-shadow-off': 'shadow-none', 'wave-color': ACCENT,
        // antd's loading icon: dark on an unchecked handle (the switch dims it), the accent on a checked one.
        'spin-fg': 'fg-secondary', 'spin-fg-checked': ACCENT,
    },
    // Checked swaps the track colour; Disabled keeps it (antd dims the whole switch, see `dimmed`) and drops the handle's shadow.
    persistentStates: {
        checked: { prop: 'checked', tokens: { 'track-bg': 'track-bg-checked', 'spin-fg': 'spin-fg-checked' }, previews: { hover: { 'track-bg': 'track-bg-checked-hover' } } },
        disabled: { prop: 'disabled', tokens: { 'handle-shadow': 'handle-shadow-off' } },
        // The checked track of a disabled switch: Checked's rule stands down while disabled, so this one (declared after) keeps the colour.
        checkedDisabled: { prop: 'checkedDisabled', marker: true, tokens: { 'track-bg': 'track-bg-checked' } },
    },
    // A click turns Checked on and off.
    toggle: { prop: 'checked' },
    // The click wave is Button's generic mechanism (the track ripples in the accent colour); the ring itself is not drawn.
    interaction: { focus: 'outline', wave: true },
    // Motion (antd, timings and easings only): the track recolours over 0.2s; the handle grows 4px
    // while pressed over 0.2s (flex-end keeps its far edge on the padding, so it grows toward the
    // inside). The checked prop moves the handle by alignment on every surface: the travel always
    // spans the real track width. Play and the export read it; the canvas stays static.
    motion: {
        transitions: [
            { key: 'root', props: ['background-color'], duration: '0.2s', timing: 'ease' },
            { key: 'handle', props: ['width'], duration: '0.2s', timing: 'ease-in-out' },
        ],
        press: { key: 'handle', token: 'handleSize', prop: 'width', growRatio: 0.3 },
    },
    // Hover and focus darken the off track while nothing replaces it (the checked look wins). The focus ring itself is not drawn.
    previewStates: {
        hover: { 'track-bg': 'track-bg-hover' },
        focus: { 'track-bg': 'track-bg-focus' },
    },
    statePseudo: { hover: ':hover', focus: ':focus-visible', checked: '[data-checked]', disabled: ':disabled', checkedDisabled: '[data-checked-disabled]' },
    cursor: [{ value: 'pointer' }, { when: 'disabled', value: 'not-allowed' }, { when: 'loading', value: 'not-allowed' }],
    playOnly: [
        { id: 'spin', reason: 'the spinner turns while loading: an animation, so the canvas draws the spinner at rest' },
        { id: 'loading-click', reason: 'a loading Switch fires no click: a click is an interaction the canvas does not have' },
        { id: 'wave', reason: 'click wave is an animation on click; the canvas has no click' },
    ],
    display: {
        root: { fill: 'track-bg', radius: 'radiusFull', height: 'trackHeight', minWidth: 'trackWidth', paddingX: 'trackPadding', paddingY: 'trackPadding' },
        innerOn: { paddingStart: 'innerPadFar', paddingEnd: 'innerPadNear' },
        innerOff: { paddingStart: 'innerPadNear', paddingEnd: 'innerPadFar' },
        handle: { fill: 'handle-bg', radius: 'radiusFull', size: 'handleSize', shadow: 'handle-shadow' },
        spinner: { stroke: 'spin-fg', size: 'iconSize' },
        checkedChildren: { fill: 'handle-bg', typography: 'textTypography' },
        checkedIcon: { size: 'iconSize' },
        uncheckedChildren: { fill: 'handle-bg', typography: 'textTypography' },
        uncheckedIcon: { size: 'iconSize' },
    },
    events: [{ name: 'onClick', exposeAsTrigger: true }],
};
