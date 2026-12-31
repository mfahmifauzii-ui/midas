import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';
import { ICON_TOKENS } from './icon-slots.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

/**
 * FormItem: a label and the control it labels. The label sits in a box with the required mark; the control is a content slot (a frame that instances fill),
 * not a layer of the template: an Input goes into it. Vertical (the default) puts the label above the control, Horizontal to its left. The space between
 * them is the `labelGap` prop and nothing else (no token), and the control fills the width it is given. Under the control: `help` (the message, coloured by `validateStatus`) and `extra`. `validateStatus` also sets the control's own Status
 * (the slot's `propagate`). `rules` are data, run by Play and the export.
 * @type {TemplateSchema}
 */
export const FORM_ITEM = {
    id: 'formitem',
    name: 'FormItem',
    // The primary text part: the label text.
    primarySlot: 'label',
    // Runs `rules` on its control's value in the export.
    validation: true,
    // Inside a Form the item writes its value under `name` and starts from the form's initialValues.
    formField: { name: 'name', children: 'children' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'labelBox', kind: 'frame', layout: 'horizontal' },
        { id: 'label', kind: 'text', parent: 'labelBox', typography: 'label' },
        // The required mark sits after the label ("Email *"), shown while `required` is on.
        { id: 'requiredMark', kind: 'text', optional: true, managed: true, parent: 'labelBox', typography: 'label', shownWhen: { prop: 'required', is: true } },
        // The label's help (antd tooltip), after the mark.
        { id: 'tooltipIcon', kind: 'icon', optional: true, managed: true, parent: 'labelBox' },
        // The control and the texts under it, one column in both layouts.
        { id: 'fieldBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // The control's own box: a content slot comes after a container's parts, so it sits in one of its own, above the texts.
        { id: 'controlBox', kind: 'frame', parent: 'fieldBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'helpText', kind: 'text', optional: true, managed: true, parent: 'fieldBox', typography: 'description', shownWhen: { prop: 'help', empty: false } },
        { id: 'extraText', kind: 'text', optional: true, managed: true, parent: 'fieldBox', typography: 'description', shownWhen: { prop: 'extra', empty: false } },
    ],
    icons: [{ show: 'hasTooltip', slot: 'tooltipIcon', component: 'tooltipIcon', label: 'Tooltip icon', role: 'alertInfo', title: 'tooltip', tokens: { ...ICON_TOKENS, colour: 'fg-help' } }],
    // The label is above the control until the layout says Horizontal.
    rootLayout: 'vertical',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Label', node: { key: 'label', field: 'text' } },
        required: { source: 'literal', type: 'boolean', default: false },
        name: { source: 'literal', type: 'string', default: '' },
        requiredMark: { source: 'literal', type: 'string', default: '*', node: { key: 'requiredMark', field: 'text' }, visibleIf: { prop: 'required', is: true } },
        tooltip: { source: 'literal', type: 'string', default: '' },
        hasTooltip: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'tooltip', empty: false } } },
        tooltipIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasTooltip', is: true }, remembered: true },
        // The label's place: above the control (Vertical) or to its left (Horizontal). The root's own layout and its fixed width (343 vertical, 800 horizontal, not a variable), written on each instance.
        layout: { source: 'literal', type: 'enum', options: ['vertical', 'horizontal'], default: 'vertical', node: { key: 'root', field: 'layout' }, nodes: [{ key: 'root', field: 'width', values: { vertical: 343, horizontal: 800 } }] },
        // The width of the label box in Horizontal (none: it hugs its label); not used in Vertical, so not shown there.
        labelWidth: { source: 'literal', type: 'number', default: null, node: { key: 'labelBox', field: 'width' }, visibleIf: { prop: 'layout', is: 'horizontal' } },
        // The space between the label and the control, in both layouts: the root's gap, the one source of it.
        labelGap: { source: 'literal', type: 'number', default: 8, node: { key: 'root', field: 'gap' } },
        // The label's text sits at the start or the end of its box (antd labelAlign; a box with a width in Horizontal).
        labelAlign: { source: 'literal', type: 'enum', options: ['left', 'right'], default: 'left', node: { key: 'labelBox', field: 'primaryAlign', values: { left: 'start', right: 'end' } }, visibleIf: { prop: 'layout', is: 'horizontal' } },
        help: { source: 'literal', type: 'string', default: '', node: { key: 'helpText', field: 'text' } },
        extra: { source: 'literal', type: 'string', default: '', node: { key: 'extraText', field: 'text' } },
        validateStatus: { source: 'literal', type: 'enum', options: ['none', 'success', 'warning', 'error', 'validating'], default: 'none' },
        // antd's rules and validateTrigger: data Play and the export run on the control's value.
        rules: { source: 'literal', type: 'rules', default: [] },
        validateTrigger: { source: 'literal', type: 'enum', options: ['change', 'blur'], default: 'change' },
        // antd's hasFeedback: the control shows the status as an icon.
        hasFeedback: { source: 'literal', type: 'boolean', default: false },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'validateStatus', is: 'error' } } },
        isWarning: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'validateStatus', is: 'warning' } } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: ['iconSize', 'labelTypography', 'descriptionTypography', 'fg', 'fg-help', 'fg-extra', 'fg-error', 'fg-warning', 'fg-disabled', 'mark', 'markGap', 'helpGap'] },
    tokenKinds: { iconSize: 'length', markGap: 'length', helpGap: 'length', labelTypography: 'typography', descriptionTypography: 'typography', 'fg-help': 'color', 'fg-extra': 'color', 'fg-error': 'color', 'fg-warning': 'color', fg: 'color', 'fg-disabled': 'color', mark: 'color' },
    tokenRoles: {
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        labelTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        descriptionTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        fg: 'fg',
        'fg-help': 'fg-tertiary',
        // The extra text keeps its colour whatever the status.
        'fg-extra': 'fg-tertiary',
        'fg-error': 'error',
        'fg-warning': 'warning',
        'fg-disabled': 'fg-disabled',
        mark: 'error',
        // The space between the label and its mark ("Email *").
        markGap: 'gap-xs',
        // The space between the control and the texts under it: 4px at every Size.
        helpGap: 'gap-xs',
    },
    persistentStates: {
        isError: { prop: 'isError', tokens: { 'fg-help': 'fg-error' } },
        isWarning: { prop: 'isWarning', tokens: { 'fg-help': 'fg-warning' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { isError: '[data-is-error]', isWarning: '[data-is-warning]', disabled: ':disabled' },
    // The control this item labels: any form control.
    slots: [{ id: 'control', name: 'Control', description: 'The control this item labels', min: 1, max: 1, seed: [{ template: 'input', follow: { size: 'size' } }], seedOnCreate: true, accepts: ['input', 'antd-select', 'inputnumber', 'antd-autocomplete', 'antd-input-otp', 'antd-date-picker', 'antd-time-picker', 'antd-cascader', 'checkbox', 'antd-checkbox-group', 'radio', 'antd-radio-group', 'switch', 'antd-slider', 'antd-rate'], onlyAccepts: true, showEmpty: true, fillCounter: true, fill: true, layout: 'vertical', parent: 'controlBox',
        propagate: { validateStatus: { prop: 'status', map: { none: 'default', success: 'default', validating: 'default', warning: 'warning', error: 'error' }, also: { prop: 'feedback', when: 'hasFeedback', map: { none: 'none', success: 'success', validating: 'validating', warning: 'warning', error: 'error' } } } } }],
    display: {
        root: {},
        labelBox: { gap: 'markGap' },
        fieldBox: { gap: 'helpGap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        requiredMark: { fill: 'mark', typography: 'labelTypography' },
        tooltipIcon: { size: 'iconSize' },
        helpText: { fill: 'fg-help', typography: 'descriptionTypography' },
        extraText: { fill: 'fg-extra', typography: 'descriptionTypography' },
    },
    events: [],
};
