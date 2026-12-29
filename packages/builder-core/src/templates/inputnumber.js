import { INPUT_BASE as INPUT } from './input-base.js';
import { inputFamily, CLEAR, COUNT } from './input-family.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// InputNumber: the Input for numbers (antd InputNumber). Mode spinner puts a minus button at the left edge and a plus button at the right, with the number centred (it is what the
// Quantity Selector was); mode input is the field with its handler column. min, max, step and precision are props. The input fills the width. While `controls` is on and its position is right, a handler
// column is pinned to the right edge (out of the flow, so it never adds height: the control is as tall as an Input of the same Size): the full height inside the border, a small control
// wide, a one pixel divider on its inline-start side, and two halves of 50% each split by a one pixel divider, a small Solar chevron centred in each, the outer right corners rounded to
// the radius. The column is a container of the anatomy holding the two halves (containers nest one level), each holding its chevron; there is no icon to pick. An arrow whose limit
// the value has reached takes the disabled arrow colour and its half takes no click (a colour token, never a hidden layer). The canvas always draws the column, static. Play and the
// export reveal it on hover and focus (`reveal`, antd's 0.2s), colour a chevron on the hover and press of its half, and never reveal it on a disabled control. A click on a half in Play
// steps the value by `step` within the limits and a blur commits the typed text as a number (or restores the last committed value); the export reports the press (`onStep`) and the
// commit (`onCommit`). The clear icon and the counter are out of scope.

/** The column is there: `noStepper` is read from the two props, so the stylesheet, the containers and the glyphs follow one switch. */
const CONTROLS_ON = { prop: 'noStepper', is: false };
/** The spinner's two buttons are there. */
const SPINNER_ON = { prop: 'isSpinner', is: true };
/** A spinner button: a square the height of the control that centres its glyph, divided from the number by a border. */
const SIDE = { kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fillV: true, managed: true, shownWhen: SPINNER_ON };
/** A half: it fills its share of the column and centres its chevron on both axes. */
const HALF = { kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', fill: true, fillV: true, parent: 'stepper', managed: true, shownWhen: CONTROLS_ON };

/** @type {TemplateSchema} */
export const INPUTNUMBER = inputFamily({
    id: 'inputnumber',
    name: 'InputNumber',
    sampleProps: { placeholder: 'Enter number' },
    dropped: {
        anatomy: [...CLEAR.anatomy, ...COUNT.anatomy],
        icons: CLEAR.icons,
        props: [...CLEAR.props, ...COUNT.props, 'maxLength', 'minLength'],
        tokens: [...CLEAR.tokens.filter(t => t !== 'clearIconSize'), ...COUNT.tokens],
        playOnly: CLEAR.playOnly,
        // The root's two sides are set apart: the end side keeps the text clear of the column while it is there.
        display: { root: ['paddingX'] },
    },
    added: {
        element: { ...INPUT.element, stepper: true },
        isControl: true,
        anatomy: [
            { id: 'minusBox', ...SIDE, strokeSides: 'right' },
            { id: 'minus', kind: 'glyph', glyph: 'minus', parent: 'minusBox', optional: true, managed: true, shownWhen: SPINNER_ON },
            { id: 'stepper', kind: 'frame', layout: 'vertical', counterAlign: 'center', edge: 'right', strokeSides: 'left', managed: true, shownWhen: CONTROLS_ON },
            { id: 'stepUpBox', ...HALF, primaryAlign: 'center' },
            { id: 'stepUp', kind: 'glyph', glyph: 'chevronUp', parent: 'stepUpBox', optional: true, managed: true, shownWhen: CONTROLS_ON },
            // The divider between the halves is the border on top of the lower half.
            { id: 'stepDownBox', ...HALF, strokeSides: 'top' },
            { id: 'stepDown', kind: 'glyph', glyph: 'chevronDown', parent: 'stepDownBox', optional: true, managed: true, shownWhen: CONTROLS_ON },
            { id: 'plusBox', ...SIDE, strokeSides: 'left' },
            { id: 'plus', kind: 'glyph', glyph: 'plus', parent: 'plusBox', optional: true, managed: true, shownWhen: SPINNER_ON },
        ],
        anatomyBefore: { minusBox: 'prefixIcon', minus: 'prefixIcon' },
        // The number is centred between the spinner's buttons.
        anatomyPatch: { value: { centerWhen: 'isSpinner' } },
        props: {
            min: { source: 'literal', type: 'number', decimal: true, default: null, atMost: 'max' },
            max: { source: 'literal', type: 'number', decimal: true, default: null },
            step: { source: 'literal', type: 'number', decimal: true, default: 1 },
            precision: { source: 'literal', type: 'number', default: null },
            controls: { source: 'literal', type: 'boolean', default: true },
            mode: { source: 'literal', type: 'enum', options: ['input', 'spinner'], default: 'input', control: 'segmented', visibleIf: { prop: 'controls', is: true } },
            controlsPosition: { source: 'literal', type: 'enum', options: ['right', 'none'], default: 'right', control: 'segmented', visibleIf: { all: [{ prop: 'controls', is: true }, { prop: 'mode', is: 'input' }] } },
            isSpinner: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'mode', is: 'spinner' }, { prop: 'controls', is: true }] } } },
            // True while there is no column: read from the two props above (never stored), so one switch drives the layers.
            noStepper: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'controls', is: false }, { prop: 'controlsPosition', is: 'none' }, { prop: 'mode', is: 'spinner' }, { all: [{ prop: 'mode', is: 'input' }, { prop: 'disabled', is: true }] }, { all: [{ prop: 'mode', is: 'input' }, { prop: 'readOnly', is: true }] }] } } },
            // True while the value has reached a limit: it recolours the arrow and mutes its half, and is read from the value, never stored.
            atMin: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'min', cmp: 'lte' } },
            atMax: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'max', cmp: 'gte' } },
            // Past a limit (typed by hand): antd's out-of-range, the text in the error colour.
            underMin: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'min', cmp: 'lt' } },
            overMax: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'max', cmp: 'gt' } },
        },
        // The chevrons are small (one clear-icon step below the Size), the column is a small control wide, the dividers a border thick. The arrows rest in the secondary text colour (antd
        // tertiary is not a base role) so the disabled arrow colour reads as different; a hovered half takes the brand colour, a pressed one its active colour.
        tokens: { fromSize: ['paddingEnd', 'paddingEndSide', 'stepIconSize', 'stepWidth', 'noPadding', 'sideSize'], fromVariant: ['fg-out', 'step-up-fg', 'step-down-fg', 'step-fg-disabled', 'step-hover-fg', 'step-active-fg', 'step-border', 'step-bg'] },
        tokenKinds: {
            paddingEnd: 'length', paddingEndSide: 'length', stepIconSize: 'length', stepWidth: 'length', noPadding: 'length', sideSize: 'length',
            'fg-out': 'color', 'step-up-fg': 'color', 'step-down-fg': 'color', 'step-fg-disabled': 'color', 'step-hover-fg': 'color', 'step-active-fg': 'color', 'step-border': 'color', 'step-bg': 'color',
        },
        tokenRoles: {
            stepIconSize: { xs: 'gap-sm', sm: 'clear-icon-xs', md: 'clear-icon-sm', lg: 'clear-icon-md', xl: 'clear-icon-lg', default: 'clear-icon-sm' },
            // The column is as wide as antd's handler (22px, which the base data holds as Switch's track height); the text ends a little before it (the small control height, 24px) while it is
            // there, and runs to the side padding without it.
            stepWidth: 'switch-height',
            paddingEnd: 'height-sm',
            paddingEndSide: INPUT.tokenRoles.paddingX,
            // The spinner's buttons sit on the edges: the inset is the border's own, so canvas and CSS (which takes the border out of the padding) agree. A button is as wide as the control is tall and as tall as it fills.
            noPadding: 'border-width',
            sideSize: INPUT.tokenRoles.height,
            'fg-out': 'danger', 'step-up-fg': 'clear-hover', 'step-down-fg': 'clear-hover', 'step-fg-disabled': 'fg-disabled', 'step-hover-fg': 'brand', 'step-active-fg': 'brand-active', 'step-border': 'border', 'step-bg': 'transparent',
        },
        display: {
            root: { paddingStart: 'paddingX', paddingEnd: 'paddingEnd' },
            stepper: { fill: 'step-bg', radiusEnd: 'radius', width: 'stepWidth', height: 'height', stroke: 'step-border', strokeWidth: 'borderWidth' },
            stepDownBox: { stroke: 'step-border', strokeWidth: 'borderWidth' },
            minusBox: { width: 'sideSize', stroke: 'step-border', strokeWidth: 'borderWidth' },
            plusBox: { width: 'sideSize', stroke: 'step-border', strokeWidth: 'borderWidth' },
            minus: { fill: 'step-down-fg', size: 'iconSize' },
            plus: { fill: 'step-up-fg', size: 'iconSize' },
            stepUp: { fill: 'step-up-fg', size: 'stepIconSize' },
            stepDown: { fill: 'step-down-fg', size: 'stepIconSize' },
        },
        // A limit recolours its arrow; disabled recolours both and is declared last, so it wins. `noStepper` is a marker (never the state the instance is in): it says a data attribute the containers follow and gives the end padding back when there is no column.
        persistentStates: {
            noStepper: { prop: 'noStepper', tokens: { paddingEnd: 'paddingEndSide' }, marker: true },
            isSpinner: { prop: 'isSpinner', tokens: { paddingX: 'noPadding', paddingY: 'noPadding', paddingEnd: 'noPadding' }, marker: true },
            atMin: { prop: 'atMin', tokens: { 'step-down-fg': 'step-fg-disabled' } },
            atMax: { prop: 'atMax', tokens: { 'step-up-fg': 'step-fg-disabled' } },
            underMin: { prop: 'underMin', tokens: { fg: 'fg-out' } },
            overMax: { prop: 'overMax', tokens: { fg: 'fg-out' } },
            disabled: { prop: 'disabled', tokens: { ...INPUT.persistentStates.disabled.tokens, 'step-up-fg': 'step-fg-disabled', 'step-down-fg': 'step-fg-disabled' } },
            readOnly: { ...INPUT.persistentStates.readOnly, tokens: { ...INPUT.persistentStates.readOnly.tokens, 'step-up-fg': 'step-fg-disabled', 'step-down-fg': 'step-fg-disabled' } },
        },
        statePseudo: { noStepper: '[data-no-stepper]', isSpinner: '[data-is-spinner]', atMin: '[data-at-min]', atMax: '[data-at-max]', underMin: '[data-under-min]', overMax: '[data-over-max]' },
        control: { ...Object.fromEntries(Object.entries(INPUT.control).filter(([k]) => !['count', 'maxlength', 'minlength'].includes(k))), number: { min: 'min', max: 'max', step: 'step', precision: 'precision' } },
        // A click on a half steps; the half is muted and takes no click at its limit, and colours its chevron on hover and press.
        press: [
            { slot: 'stepUpBox', step: 1, glyph: 'stepUp', grow: 1.5, hoverFill: 'step-hover-fg', activeFill: 'step-active-fg', blockedBy: 'atMax' },
            { slot: 'stepDownBox', step: -1, glyph: 'stepDown', grow: 1.5, hoverFill: 'step-hover-fg', activeFill: 'step-active-fg', blockedBy: 'atMin' },
            { slot: 'minusBox', step: -1, glyph: 'minus', hoverFill: 'step-hover-fg', activeFill: 'step-active-fg', blockedBy: 'atMin' },
            { slot: 'plusBox', step: 1, glyph: 'plus', hoverFill: 'step-hover-fg', activeFill: 'step-active-fg', blockedBy: 'atMax' },
        ],
        // antd shows the handler column on hover and focus only, every property of it transitioning over motionDurationMid (0.2s, the default easing); Play and the export fade it in
        // while it slides in from the right edge (a width off to the side), and back out on leave; the control clips the slide. The canvas draws it always.
        reveal: { slot: 'stepper', duration: '0.2s', easing: 'ease', slide: '100%' },
    },
});
