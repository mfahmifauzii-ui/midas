import { presetRole } from './color-presets.js';
import { FEEDBACK_DISPLAY, FEEDBACK_KINDS, FEEDBACK_PROP, FEEDBACK_ROLES, FEEDBACK_TOKENS, feedbackAnatomy } from './feedback.js';
import { PANEL_KINDS, PANEL_ROLES, PANEL_TOKENS, panelDisplay } from './popup-panel.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Select (antd Select, mode single or multiple): a trigger that shows the selected option's text (their labels joined in mode multiple), with a chevron, and under it the list of Select Option instances.
// The list is a layer that starts hidden on the canvas (`startHidden`) and sits flush under the trigger, as in Play (no gap). In Play and the export the trigger opens it (a local `open` state): it sits under the trigger, flips above it when there is
// no room below, and closes on an outside click, Escape or a pick (popup.js). The list is real layers, made hidden.
// The selected option is the one that is active (exclusive in the list); the trigger's text is that option's label, written by the sync (`mirror`) and,
// in Play, on each click. Size is the one variable dimension. Ant Design structure only.

/** @type {TemplateSchema} */
export const SELECT = {
    id: 'antd-select',
    name: 'Select',
    primarySlot: 'triggerText',
    // Takes its FormItem's status in the export.
    formControl: true,
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'listbox' }, disabledState: 'disabled', blockClickProps: [], popupRender: 'optionsBox' },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // antd's prefix: text or an icon before the value.
        { id: 'prefixIcon', kind: 'icon', parent: 'trigger', optional: true, managed: true },
        { id: 'prefixText', kind: 'text', parent: 'trigger', optional: true, managed: true, typography: 'text', shownWhen: { all: [{ prop: 'hasPrefix', is: true }, { prop: 'prefixKind', is: 'text' }, { prop: 'prefixText', empty: false }] } },
        // In mode multiple the chosen options, as Tags: one for each option, shown while it is chosen.
        { id: 'chipsBox', kind: 'frame', parent: 'trigger', layout: 'horizontal', wrap: true, primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'multi', is: true }, hideWhen: 'blank' },
        // The trigger's text: no prop, the sync writes the selected option's label into it, or the placeholder while none is (see the slot's mirror).
        { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: 'Select', fill: true, hideWhen: 'chipped' },
        // The clear button, there while Allow clear is on: the press deselects every option.
        { id: 'clearBox', kind: 'frame', parent: 'trigger', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'allowClear', is: true }, hideWhen: 'blank' },
        { id: 'clear', kind: 'icon', parent: 'clearBox', optional: true, managed: true },
        ...feedbackAnatomy('trigger'),
        // While loading the spinner stands where the chevron does.
        { id: 'chevron', kind: 'icon', parent: 'trigger', optional: true, managed: true },
        // The list starts hidden on the canvas (the eye shows it); Play and the export draw it as the trigger's popup.
        { id: 'optionsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true, clip: true },
    ],
    icons: [
        { show: 'hasPrefix', placement: 'prefixKind', slot: 'prefixIcon', component: 'prefixIcon', label: 'Prefix icon', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { show: { prop: 'loading', is: false }, slot: 'chevron', component: 'chevronIcon', label: 'Chevron icon', role: 'chevronDown', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { show: 'allowClear', slot: 'clear', component: 'clearIcon', role: 'close', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize', hoverColour: 'fg' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'filled', 'borderless', 'underlined'], defaultMode: 'outlined' },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'warning'], defaultMode: 'default' },
        feedback: FEEDBACK_PROP,
        // antd's mode: one value, or any number of them.
        mode: { source: 'literal', type: 'enum', options: ['single', 'multiple', 'tags'], default: 'single' },
        multi: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'mode', is: 'multiple' }, { prop: 'mode', is: 'tags' }] } } },
        // Mode tags also takes typed text as an option of its own, so it is always searchable.
        tagging: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'mode', is: 'tags' } } },
        // Something is chosen in mode multiple: the chips stand where the text did.
        chipped: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'multi', is: true }, { prop: 'blank', is: false }] } } },
        placeholder: { source: 'literal', type: 'string', default: 'Select' },
        hasPrefix: { source: 'literal', type: 'boolean', default: false },
        prefixKind: { source: 'literal', type: 'enum', options: ['text', 'icon'], default: 'text', slots: { icon: 'prefixIcon' }, control: 'segmented', visibleIf: { prop: 'hasPrefix', is: true }, remembered: true },
        prefixText: { source: 'literal', type: 'string', default: '', node: { key: 'prefixText', field: 'text' }, visibleIf: { all: [{ prop: 'hasPrefix', is: true }, { prop: 'prefixKind', is: 'text' }] }, remembered: true },
        prefixIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { all: [{ prop: 'hasPrefix', is: true }, { prop: 'prefixKind', is: 'icon' }] }, remembered: true },
        allowClear: { source: 'literal', type: 'boolean', default: false },
        clearIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'allowClear', is: true }, remembered: true },
        chevronIcon: { source: 'literal', type: 'iconComponent', default: null },
        disabled: { source: 'literal', type: 'boolean', default: false },
        loading: { source: 'literal', type: 'boolean', default: false },
        // Where the list opens (antd placement); Play flips it when there is no room on that side.
        placement: { source: 'literal', type: 'enum', options: ['bottom-left', 'bottom-right', 'top-left', 'top-right'], default: 'bottom-left' },
        // On, the list is as wide as the trigger; off, it is at least that wide and as wide as its options.
        popupMatchSelectWidth: { source: 'literal', type: 'boolean', default: true },
        // A field in the open trigger filters the options; none left shows notFoundContent (Play and the export).
        showSearch: { source: 'literal', type: 'boolean', default: false },
        searchable: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'showSearch', is: true }, { prop: 'mode', is: 'tags' }] } } },
        // The most options mode multiple or tags takes (0: no limit), and the list's height before it scrolls (Play and the export).
        maxCount: { source: 'literal', type: 'number', default: 0, visibleIf: { any: [{ prop: 'mode', is: 'multiple' }, { prop: 'mode', is: 'tags' }] } },
        // Chips past this many hide behind one that counts them, and a chip's text past this length is cut (0: no limit). Typing one of the
        // separator characters in mode tags makes a tag at once (Play and the export).
        maxTagCount: { source: 'literal', type: 'number', default: 0, visibleIf: { any: [{ prop: 'mode', is: 'multiple' }, { prop: 'mode', is: 'tags' }] } },
        maxTagTextLength: { source: 'literal', type: 'number', default: 0, visibleIf: { any: [{ prop: 'mode', is: 'multiple' }, { prop: 'mode', is: 'tags' }] } },
        tokenSeparators: { source: 'literal', type: 'string', default: '', visibleIf: { prop: 'mode', is: 'tags' } },
        listHeight: { source: 'literal', type: 'number', default: 256 },
        notFoundContent: { source: 'literal', type: 'string', default: 'Not Found', visibleIf: { prop: 'showSearch', is: true } },
        // Set by the sync (and Play) while no option is selected: the trigger's text takes the placeholder colour.
        blank: { source: 'literal', type: 'boolean', default: false, internal: true },
    },
    slots: [
        // The options: Select Option instances only. A new Select starts with two, the first selected; the Plus row adds one.
        {
            id: 'options', name: 'Option', description: 'The options of the list', holds: 'instance', accepts: ['antd-select-option'], onlyAccepts: true, min: 2, start: 2, showEmpty: true,
            layout: 'vertical', box: 'optionsBox', seed: [{ template: 'antd-select-option', props: { label: 'Option' }, follow: { size: 'size' } }],
            selected: 'active', group: 'heading', groupedBy: { prop: 'grouped', heading: 'heading' }, mirror: 'triggerText', emptyProp: 'placeholder', emptyFlag: 'blank',
            // In mode multiple the trigger joins the chosen labels, a click toggles an option and the list stays open.
            multiple: { when: 'multi', separator: ', ' },
        },
        // The chips of the chosen options (mode multiple): the sync makes one Tag for each option and shows the chosen ones (`chipsOf`).
        {
            id: 'chips', name: 'Chip', description: 'The chosen options in mode multiple', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, start: 0, showEmpty: true,
            layout: 'horizontal', box: 'chipsBox', chipsOf: 'options', maxTagCount: 'maxTagCount', maxTagTextLength: 'maxTagTextLength', seed: [{ template: 'antd-tag', props: { closable: true }, modes: { color: 'neutral' }, follow: { size: 'size' } }],
        },
    ],
    tokens: {
        fromSize: [...PANEL_TOKENS, 'popupPadding', 'popupGap', 'height', 'radiusSize', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'iconSize', 'gap', 'fg', 'fg-icon', 'fg-placeholder', 'fg-disabled'],
        // The trigger's look: outlined has all four sides, filled a fill and no border, borderless neither, underlined the bottom side alone.
        fromVariant: ['bg', 'bg-disabled', 'radius', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth'],
        fromStatus: ['trigger-border', 'border-open', ...FEEDBACK_TOKENS],
    },
    tokenKinds: {
        ...FEEDBACK_KINDS,
        ...PANEL_KINDS,
        popupPadding: 'length', popupGap: 'length', 'fg-icon': 'color', 'fg-placeholder': 'color', 'bg-disabled': 'color',
        borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length',
        radius: 'length', height: 'length', radiusSize: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length', textTypography: 'typography', iconSize: 'length', gap: 'length',
        bg: 'color', fg: 'color', 'fg-disabled': 'color', border: 'color', 'trigger-border': 'color', 'border-open': 'color',
    },
    tokenRoles: {
        ...FEEDBACK_ROLES,
        // antd's dropdown: the elevated panel (no border), paddingXXS inside it.
        ...PANEL_ROLES,
        popupPadding: roleLadder(['space-2', 'space-4', 'space-4', 'space-4', 'space-4']),
        // The list stands this far from its trigger.
        popupGap: 'gap-xs',
        'fg-icon': 'fg-secondary',
        'fg-placeholder': 'placeholder',
        // antd's selector is controlHeight high (controlHeightSM small, LG large), its corner borderRadius by size (SM, LG); underlined has none.
        radius: { outlined: './radiusSize', filled: './radiusSize', borderless: './radiusSize', underlined: 'radius-none' },
        height: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        radiusSize: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
        // antd's paddingBlock: what controlHeight leaves of the line, less the border (4 at md, as Input's).
        paddingY: { xs: 'padding-y-xs', sm: 'padding-y-sm', md: 'input-padding-y-md', lg: 'input-padding-y-lg', xl: 'input-padding-y-xl', default: 'input-padding-y-md' },
        borderWidth: 'border-width',
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        bg: { outlined: 'bg', filled: 'bg-subtle', borderless: 'transparent', underlined: 'transparent' },
        'bg-disabled': { outlined: 'bg-disabled', filled: 'bg-disabled', borderless: 'transparent', underlined: 'transparent' },
        borderLeftWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderTopWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderRightWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderBottomWidth: { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width' },
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        // The trigger's own border: the Open preview takes it to the brand colour.
        'trigger-border': { default: 'border', error: 'error', warning: 'warning' },
        'border-open': { default: presetRole('primary', 'solid'), error: 'error', warning: 'warning' },
    },
    persistentStates: {
        // Marker states: the root says the mode, so the stylesheet hides the text while chips stand.
        multi: { prop: 'multi', marker: true, tokens: {} },
        blank: { prop: 'blank', tokens: { fg: 'fg-placeholder' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled' } },
    },
    // Open (Behavior preview, studio only, never animated): the trigger's border takes the brand colour. Disabled ignores it (preview.js).
    // Focus (keyboard only, :focus-visible): the trigger or an option has focus, so the trigger's border takes the brand colour (the root's :has form in the export).
    previewStates: { open: { 'trigger-border': 'border-open' }, focus: { 'trigger-border': 'border-open' } },
    studioPreviews: ['open'],
    statePseudo: { multi: '[data-multi]', chipped: '[data-multi]:not([data-blank])', blank: '[data-blank]', disabled: ':disabled', open: '[data-open]', focus: ':has(:focus-visible)' },
    parts: [
        // While loading, the arc stands in the chevron's place.
        { id: 'spinner', kind: 'frame', parent: 'trigger', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' }, shownWhen: { prop: 'loading', is: true }, spin: true, arc: { size: 14, start: -90, sweep: 25, ratio: 75, width: 1.5 } },
    ],
    playOnly: [{ id: 'spin', reason: 'the spinner turns while loading: an animation, so the canvas draws it at rest' }],
    display: {
        ...FEEDBACK_DISPLAY,
        root: { gap: 'popupGap' },
        chipsBox: { gap: 'gap' },
        trigger: { fill: 'bg', stroke: 'trigger-border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth', radius: 'radius', minHeight: 'height', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        triggerText: { fill: 'fg', typography: 'textTypography' },
        prefixText: { fill: 'fg', typography: 'textTypography' },
        prefixIcon: { size: 'iconSize' },
        chevron: { size: 'iconSize' },
        optionsBox: panelDisplay('popupPadding'),
        clear: { size: 'iconSize' },
        spinner: { size: 'iconSize' },
    },
    // The trigger's press flips the local `open` state; the options box is the popup it shows.
    press: [{ slot: 'trigger', toggleState: 'open' }, { slot: 'clearBox', clear: true }],
    popups: [{ slot: 'options', state: 'open', controlled: true, closeOnPick: true, matchTrigger: true, align: 'placement', matchProp: 'popupMatchSelectWidth', search: 'searchable', tags: 'tagging', separators: 'tokenSeparators', maxCount: 'maxCount', heightProp: 'listHeight', notFound: 'notFoundContent', gap: 'popupGap' }],
    events: [],
};
