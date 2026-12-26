import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// CheckableTag (antd Tag.CheckableTag): a Tag that toggles. Unchecked it is a clear box with the text colour, the brand text on hover; checked it is the brand fill with
// the light text, a lighter brand on hover. A click flips it in Play (the toggle); the export reports onChange. Sizes are Tag's roles.

/** @type {TemplateSchema} */
export const CHECKABLE_TAG = {
    id: 'antd-checkable-tag',
    name: 'Checkable Tag',
    primarySlot: 'label',
    sampleProps: { label: 'Tag' },
    element: { tag: 'span', attrs: { role: 'checkbox', tabindex: '0' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'icon', kind: 'icon', optional: true, managed: true },
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [{ show: 'hasIcon', slot: 'icon', component: 'icon', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } }],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Tag', node: { key: 'label', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        checked: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'paddingX', 'iconSize', 'radius', 'gap', 'labelTypography', 'bg', 'fg', 'fg-hover', 'bg-checked', 'bg-checked-hover', 'bg-checked-active', 'fg-checked', 'bg-disabled', 'fg-disabled'],
    },
    tokenKinds: {
        height: 'length', paddingX: 'length', iconSize: 'length', radius: 'length', gap: 'length', labelTypography: 'typography',
        bg: 'color', fg: 'color', 'fg-hover': 'color', 'bg-checked': 'color', 'bg-checked-hover': 'color', 'bg-checked-active': 'color', 'fg-checked': 'color', 'bg-disabled': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        height: { xs: 'tag-height-xs', sm: 'tag-height-sm', md: 'tag-height', lg: 'tag-height-lg', xl: 'tag-height-xl', default: 'tag-height' },
        paddingX: 'tag-padding-x', iconSize: 'tag-icon-size', radius: 'radius-sm', gap: 'gap-xs', labelTypography: 'text-xs',
        bg: 'transparent', fg: 'fg', 'fg-hover': 'brand', 'bg-checked': 'brand', 'bg-checked-hover': 'brand-hover', 'bg-checked-active': 'brand-active', 'fg-checked': 'solid-text',
        'bg-disabled': 'bg-disabled', 'fg-disabled': 'fg-disabled',
    },
    // Checked fills it; its hover and press are a lighter and a deeper brand (the state's own previews). Disabled is declared last and wins.
    persistentStates: {
        checked: { prop: 'checked', tokens: { bg: 'bg-checked', fg: 'fg-checked' }, previews: { hover: { bg: 'bg-checked-hover' }, active: { bg: 'bg-checked-active' } } },
        disabled: { prop: 'disabled', tokens: { bg: 'bg-disabled', fg: 'fg-disabled' } },
    },
    previewStates: { hover: { fg: 'fg-hover' }, active: { fg: 'fg-hover' } },
    statePseudo: { hover: ':hover', active: ':active', checked: '[data-checked]', disabled: ':disabled' },
    toggle: { prop: 'checked', aria: 'checked' },
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: '0.2s', timing: 'ease' }] },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', height: 'height', paddingX: 'paddingX', gap: 'gap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        icon: { size: 'iconSize' },
    },
    events: [{ name: 'onClick', exposeAsTrigger: true }],
};
