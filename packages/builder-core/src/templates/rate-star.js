import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rate Star (one star of antd's Rate): the character, drawn as two halves (antd's rc-rate-star-first and -second): each half is a clipped box holding the whole character,
// the first showing its left half, the second its right half, so a half star colours the first half alone. The character is an icon (the star by default) or a text
// (antd's `character`, a letter or a sign), the same in both halves. antd's star yellow while it is filled, the split colour while it is empty. The Rate sets Filled and
// Half by place (its value), the character and the tooltip; a star with a tooltip shows it above itself while the pointer is over it (Play and the export). Size is the
// five Midas steps (the star's size).

const icon = (slot, colour) => ({ show: { prop: 'textCharacter', is: false }, slot, component: 'icon', role: 'star', label: 'Character', tokens: { colour, disabledColour: colour, size: 'iconSize' } });
const charShown = { all: [{ prop: 'textCharacter', is: true }, { prop: 'character', empty: false }] };
// A text character sits in a box as wide as the star, centred, so both halves cut the same text at its middle.
const charText = (id, parent) => [
    { id: `${id}Box`, kind: 'frame', parent, layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: charShown },
    { id, kind: 'text', parent: `${id}Box`, optional: true, managed: true, fill: true, align: 'center', typography: 'character', shownWhen: charShown },
];

/** @type {TemplateSchema} */
export const RATE_STAR = {
    id: 'antd-rate-star',
    name: 'Rate Star',
    primarySlot: 'charFirst',
    element: { tag: 'span', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'starBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        // The halves share the star's width; each clips the whole character to its side.
        { id: 'firstHalf', kind: 'frame', parent: 'starBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, fillV: true, clip: true },
        { id: 'starFirst', kind: 'icon', parent: 'firstHalf', optional: true, managed: true },
        ...charText('charFirst', 'firstHalf'),
        { id: 'secondHalf', kind: 'frame', parent: 'starBox', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, fillV: true, clip: true },
        { id: 'starSecond', kind: 'icon', parent: 'secondHalf', optional: true, managed: true },
        ...charText('charSecond', 'secondHalf'),
        // antd's tooltips: a hover popup over the star (hidden on the canvas, made only while the star has a tooltip).
        { id: 'tipBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, startHidden: true, shownWhen: { prop: 'tooltip', empty: false } },
        { id: 'tip', name: 'Tooltip', kind: 'text', parent: 'tipBox', optional: true, managed: true, typography: 'tip', shownWhen: { prop: 'tooltip', empty: false } },
    ],
    icons: [icon('starFirst', 'fgFirst'), icon('starSecond', 'fgSecond')],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // antd's character, set by the Rate: an icon (the star) or a text.
        textCharacter: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'textCharacter', is: false }, remembered: true },
        character: { source: 'literal', type: 'string', default: 'A', visibleIf: { prop: 'textCharacter', is: true }, node: { key: 'charFirst', field: 'text' }, nodes: [{ key: 'charSecond', field: 'text' }] },
        filled: { source: 'literal', type: 'boolean', default: false },
        // The first half alone is filled (antd's allowHalf: a value of 2.5 half fills the third star).
        half: { source: 'literal', type: 'boolean', default: false },
        // The pointer is over this star or a later one (Play): it shows as filled, previewing the rating a click would give; a half preview fills the first half.
        preview: { source: 'literal', type: 'boolean', default: false },
        previewHalf: { source: 'literal', type: 'boolean', default: false },
        tooltip: { source: 'literal', type: 'string', default: '', node: { key: 'tip', field: 'text' } },
        tooltipPlacement: { source: 'literal', type: 'enum', options: ['top', 'bottom', 'auto'], default: 'top', visibleIf: { prop: 'tooltip', empty: false } },
    },
    // antd: a 20 px star, #fadb14 (the warning colour) when filled, the split colour when empty; the tooltip is the Tooltip's bubble.
    tokens: { fromSize: ['iconSize', 'fgFirst', 'fgSecond', 'fg-filled', 'characterTypography', 'tipGap', 'tipPaddingX', 'tipPaddingY', 'tipRadius', 'tipTypography', 'tip-shadow', 'tip-bg', 'tip-fg'] },
    tokenKinds: {
        iconSize: 'length', fgFirst: 'color', fgSecond: 'color', 'fg-filled': 'color', characterTypography: 'typography',
        tipGap: 'length', tipPaddingX: 'length', tipPaddingY: 'length', tipRadius: 'length', tipTypography: 'typography', 'tip-bg': 'color', 'tip-shadow': 'dropShadow', 'tip-fg': 'color',
    },
    tokenRoles: {
        iconSize: roleLadder(['space-12', 'space-16', 'space-20', 'space-24', 'space-32']),
        fgFirst: 'fill-secondary',
        fgSecond: 'fill-secondary',
        'fg-filled': 'preset-warning-solid',
        characterTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-lg']),
        tipGap: roleLadder(['gap-xs', 'gap-xs', 'gap-sm', 'gap-sm', 'gap']),
        tipPaddingX: spaceLadder([4, 6, 8, 10, 12]),
        tipPaddingY: spaceLadder([2, 4, 6, 8, 10]),
        tipRadius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        tipTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        'tip-bg': 'bg-spotlight', 'tip-shadow': 'shadow-popover',
        'tip-fg': 'solid-text',
    },
    // A half star fills its first half; a whole one (filled or previewed) both, declared after the halves.
    persistentStates: {
        half: { prop: 'half', tokens: { fgFirst: 'fg-filled' } },
        previewHalf: { prop: 'previewHalf', tokens: { fgFirst: 'fg-filled' } },
        filled: { prop: 'filled', tokens: { fgFirst: 'fg-filled', fgSecond: 'fg-filled' } },
        preview: { prop: 'preview', tokens: { fgFirst: 'fg-filled', fgSecond: 'fg-filled' } },
    },
    previewStates: {},
    statePseudo: { half: '[data-half]', previewHalf: '[data-fill-preview-half]', filled: '[data-filled]', preview: '[data-fill-preview]', tipOpen: '[data-tip-open]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'tipGap' },
        starBox: { size: 'iconSize' },
        starFirst: { size: 'iconSize' },
        starSecond: { size: 'iconSize' },
        charFirstBox: { width: 'iconSize' },
        charSecondBox: { width: 'iconSize' },
        charFirst: { fill: 'fgFirst', typography: 'characterTypography' },
        charSecond: { fill: 'fgSecond', typography: 'characterTypography' },
        tipBox: { fill: 'tip-bg', dropShadow: 'tip-shadow', radius: 'tipRadius', paddingX: 'tipPaddingX', paddingY: 'tipPaddingY' },
        tip: { fill: 'tip-fg', typography: 'tipTypography' },
    },
    slots: [{ id: 'tipContent', name: 'Tooltip', description: 'The hint shown while the pointer is over the star', holds: 'content', min: 0, layout: 'horizontal', box: 'tipBox' }],
    popups: [{ slot: 'tipContent', state: 'tipOpen', openOn: 'hover', placement: 'tooltipPlacement', layer: 'tooltip' }],
    events: [],
    // antd's starHoverScale over motionDurationMid; a disabled Rate's stars stay.
    motion: { hover: { scale: 1.1, off: '.antd-rate[data-disabled]', duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' } },
};
