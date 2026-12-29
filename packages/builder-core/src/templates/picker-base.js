import { presetRole } from './color-presets.js';
import { FEEDBACK_DISPLAY, FEEDBACK_KINDS, FEEDBACK_PROP, FEEDBACK_ROLES, FEEDBACK_TOKENS, feedbackAnatomy } from './feedback.js';
import { PANEL_KINDS, PANEL_ROLES, PANEL_TOKENS, panelDisplay } from './popup-panel.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// The Date Picker and the Time Picker share one shape (the Select's): a trigger that shows the chosen value (or its placeholder) with an icon and, while Clearable is on, a clear
// button; under it the popup, an instance content slot the designer fills. Like the Select, the trigger opens the popup (a local `open` state, popup.js); the popup is drawn on the
// canvas always. Status (default | error | warning, antd's) colours the trigger's border; Variant is antd's (outlined, filled, borderless, underlined: the bottom border alone); Size is the five
// Midas steps. Disabled and Read only do not open it. Ant Design structure only; the label and the hint are the FormItem's.

const ICON = { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' };
const CLEAR = { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize', hoverColour: 'fg' };

/**
 * A picker's schema.
 * @param {{ id: string, name: string, placeholder: string, iconRole: string, iconLabel: string, accepts: string[], seed: string, contentName: string, contentDescription: string, max?: number }} spec
 * @returns {TemplateSchema}
 */
export function pickerSchema({ id, name, placeholder, iconRole, iconLabel, accepts, seed, contentName, contentDescription, max }) {
    return {
        id,
        name,
        primarySlot: 'triggerText',
        // Takes its FormItem's status in the export.
        formControl: true,
        reportsValue: true,
        element: { tag: 'div', attrs: { role: 'combobox', 'data-date-field': '' }, disabledState: 'disabled', blockClickProps: [], extraFooter: 'popupBox' },
        anatomy: [
            { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
            // The trigger's text: no prop, Play writes the chosen value into it and back to this text when it is cleared.
            { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: placeholder, fill: true },
            // The clear button: an icon in a box of its own, there while Clearable is on; the press empties the picker.
            { id: 'clearBox', kind: 'frame', parent: 'trigger', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'clearable', is: true } },
            { id: 'clear', kind: 'icon', parent: 'clearBox', optional: true, managed: true },
            ...feedbackAnatomy('trigger'),
            { id: 'icon', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
            { id: 'popupBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', startHidden: true },
        ],
        icons: [
            { slot: 'icon', component: 'icon', label: iconLabel, role: iconRole, tokens: ICON },
            { show: 'clearable', slot: 'clear', component: 'clearIcon', role: 'close', tokens: CLEAR },
        ],
        rootLayout: 'vertical',
        rootAlign: 'start',
        rootPrimaryAlign: 'start',
        rootWidth: 280,
        props: {
            size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
            // antd's variant: outlined, filled (the subtle fill, no border), borderless, underlined (the bottom side only), as the Select's.
            variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'filled', 'borderless', 'underlined'], defaultMode: 'outlined' },
            status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'warning'], defaultMode: 'default' },
            icon: { source: 'literal', type: 'iconComponent', default: null },
            feedback: FEEDBACK_PROP,
            clearable: { source: 'literal', type: 'boolean', default: true },
            clearIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'clearable', is: true }, remembered: true },
            disabled: { source: 'literal', type: 'boolean', default: false },
            // Read only keeps the value and does not open: the disabled look on the trigger (an inert state, as the Input's).
            readOnly: { source: 'literal', type: 'boolean', default: false },
        },
        slots: [
            {
                id: 'popupContent', name: contentName, description: contentDescription, holds: 'instance', accepts, onlyAccepts: true, min: 1, start: 1, showEmpty: true,
                layout: 'horizontal', box: 'popupBox', seed: [{ template: seed, follow: { size: 'size' } }], ...(max !== undefined ? { max } : {}),
                propagate: { embedded: { prop: 'embedded', value: true, only: accepts.filter(id => id !== 'antd-picker-presets') } },
            },
        ],
        tokens: {
            fromSize: [...PANEL_TOKENS, 'popupGap', 'height', 'radiusSize', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'iconSize', 'gap', 'fg', 'fg-icon', 'fg-disabled'],
            // The look of the trigger by its variant: a fill, a radius and the sides it draws.
            fromVariant: ['bg', 'bg-disabled', 'radius', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth'],
            fromStatus: ['trigger-border', 'border-open', ...FEEDBACK_TOKENS],
        },
        tokenKinds: {
            ...PANEL_KINDS,
            popupGap: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length', textTypography: 'typography', iconSize: 'length', gap: 'length', radius: 'length', height: 'length', radiusSize: 'length',
            borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length',
            bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-icon': 'color', 'fg-disabled': 'color', 'trigger-border': 'color', 'border-open': 'color', ...FEEDBACK_KINDS,
        },
        tokenRoles: {
            ...FEEDBACK_ROLES,
            ...PANEL_ROLES,
            popupGap: 'gap-xs',
            paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
            // antd's paddingBlock: what controlHeight leaves of the line, less the border (4 at md, as Input's).
        paddingY: { xs: 'padding-y-xs', sm: 'padding-y-sm', md: 'input-padding-y-md', lg: 'input-padding-y-lg', xl: 'input-padding-y-xl', default: 'input-padding-y-md' },
            borderWidth: 'border-width',
            textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
            iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
            gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
            fg: 'fg',
            'fg-icon': 'fg-secondary',
            'fg-disabled': 'fg-disabled',
            bg: { outlined: 'bg', filled: 'bg-subtle', borderless: 'transparent', underlined: 'transparent' },
            'bg-disabled': { outlined: 'bg-disabled', filled: 'bg-disabled', borderless: 'transparent', underlined: 'transparent' },
            // antd's selector is controlHeight high (controlHeightSM small, LG large), its corner borderRadius by size (SM, LG); underlined has none.
        radius: { outlined: './radiusSize', filled: './radiusSize', borderless: './radiusSize', underlined: 'radius-none' },
        height: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        radiusSize: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
            borderLeftWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
            borderTopWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
            borderRightWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
            borderBottomWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width' },
            'trigger-border': { default: 'border', error: 'error', warning: 'warning' },
            'border-open': { default: presetRole('primary', 'solid'), error: 'error', warning: 'warning' },
        },
        persistentStates: {
            disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled' } },
            readOnly: { prop: 'readOnly', as: 'disabled', inert: true, tokens: { bg: 'bg-disabled' } },
        },
        previewStates: { open: { 'trigger-border': 'border-open' }, focus: { 'trigger-border': 'border-open' } },
        studioPreviews: ['open'],
        statePseudo: { disabled: ':disabled', readOnly: '[readonly]', open: '[data-open]', focus: ':has(:focus-visible)' },
        parts: [],
        playOnly: [],
        display: {
            root: { gap: 'popupGap' },
            trigger: {
                fill: 'bg', stroke: 'trigger-border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth',
                radius: 'radius', minHeight: 'height', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap',
            },
            triggerText: { fill: 'fg', typography: 'textTypography' },
            ...FEEDBACK_DISPLAY,
            icon: { size: 'iconSize' },
            clear: { size: 'iconSize' },
            // antd's popup: one panel holds the calendar or the time columns (and the presets), which draw no card of their own (`embedded`).
            popupBox: panelDisplay(),
        },
        // Play writes the chosen value into the trigger's text; the clear button empties it.
        dateField: { text: 'triggerText' },
        press: [{ slot: 'trigger', toggleState: 'open' }, { slot: 'clearBox', clear: true }],
        // antd's picker panel is as wide as its panels, not its trigger.
        popups: [{ slot: 'popupContent', state: 'open', gap: 'popupGap', ownWidth: true, controlled: true }],
        events: [],
    };
}
