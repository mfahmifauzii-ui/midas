import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { ICON_DEFS, ICON_DISPLAY, ICON_END, ICON_PROPS, ICON_START } from './icon-slots.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tab (antd Tabs item): one tab in a Tabs' row, a label over an indicator. An optional icon sits before or after the label, in the same row. Variant is underline only (a bar under the label, brand when the tab is
// active). Type is normal or card: the card's border, fill and radius are its modes, so the canvas and Play draw them from the variable (its padding stays a persistent state, by Size). Active is exclusive in its box: a click in Play, or turning it on in the Behavior tab,
// turns it off on the other tabs (the toggle's `exclusive`). Size is the one variable dimension besides Variant and Type. Ant Design structure only.

/** The close is quiet and darkens on hover (Play and the export only). */
/** A card on this edge (a derived marker). */
const cardAt = edge => ({ source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'card', is: true }, { prop: 'placement', is: edge }] } } });
/** An active card on this edge: the side that meets the panes opens. */
const joinAt = edge => ({ source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'card', is: true }, { prop: 'active', is: true }, { prop: 'placement', is: edge }] } } });
const CLOSE_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize', hoverColour: 'fg-hover' };

/** @type {TemplateSchema} */
export const TAB = {
    id: 'antd-tab',
    name: 'Tab',
    primarySlot: 'label',
    sampleProps: { label: 'Tab' },
    // A tab is a button-like element in a tablist (role tab); its selected state is aria-selected (the toggle's `aria`).
    element: { tag: 'div', attrs: { role: 'tab' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // The icon and the label share one row; the indicator sits under the row.
        { id: 'row', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { ...ICON_START, parent: 'row' },
        { id: 'label', kind: 'text', optional: true, managed: true, parent: 'row', typography: 'text', shownWhen: { prop: 'label', empty: false } },
        // The badge (a Badge instance) follows the label, in a box of its own.
        { id: 'badgeBox', kind: 'frame', parent: 'row', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'hasBadge', is: true } },
        { ...ICON_END, parent: 'row' },
        // The close is an icon in a box of its own, after the label: the dismiss press takes the tab's box out (Play).
        { id: 'closer', kind: 'frame', parent: 'row', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        // The indicator is a bar in its own box, which spans the tab: the box's align places the bar (start, centre or end) when it has a width.
        { id: 'indicatorBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: { all: [{ prop: 'showIndicator', is: true }, { any: [{ prop: 'placement', is: 'top' }, { prop: 'placement', is: 'bottom' }] }] } },
        { id: 'indicator', kind: 'frame', parent: 'indicatorBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // A tab of a left or right bar: the bar is a line down its edge, beside the row.
        { id: 'sideIndicatorBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fillV: true, managed: true, shownWhen: { all: [{ prop: 'showIndicator', is: true }, { any: [{ prop: 'placement', is: 'left' }, { prop: 'placement', is: 'right' }] }] } },
        { id: 'sideIndicator', kind: 'frame', parent: 'sideIndicatorBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fillV: true, managed: true, shownWhen: { any: [{ prop: 'placement', is: 'left' }, { prop: 'placement', is: 'right' }] } },
    ],
    icons: [...ICON_DEFS, { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS }],
    rootLayout: 'vertical',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    // Last on top: the bar (after the row) paints over the row's border.
    rootReverseZ: false,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['underline'], defaultMode: 'underline' },
        // Type: normal, or card (the Tabs sets it and its tabs follow).
        type: { source: 'variable', collection: 'Type', modes: ['normal', 'card'], defaultMode: 'normal' },
        label: { source: 'literal', type: 'string', default: 'Tab', node: { key: 'label', field: 'text' } },
        ...ICON_PROPS,
        // A Badge after the label (Modula's Tab: icon, label, badge).
        hasBadge: { source: 'literal', type: 'boolean', default: false },
        closable: { source: 'literal', type: 'boolean', default: false },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        // The indicator's width (px, used while Fixed is on) and its align: the Tabs sets them and its tabs follow.
        indicatorWidth: { source: 'literal', type: 'number', default: 24, node: { key: 'indicator', field: 'width' } },
        indicatorAlign: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], default: 'center', node: { key: 'indicatorBox', field: 'primaryAlign', values: { start: 'start', center: 'center', end: 'end' } } },
        // The indicator's switch: off, the bar is not drawn (the Tabs sets it and its tabs follow).
        showIndicator: { source: 'literal', type: 'boolean', default: true },
        // Fixed takes the width; off, the indicator fills the tab (written after the width, so it wins).
        indicatorFixed: { source: 'literal', type: 'boolean', default: false, node: { key: 'indicator', field: 'widthSizing', values: { true: 'fixed', false: 'fill' } } },
        // Tab has no loading state, so the placement shows with the icon only.
        iconPlacement: { ...ICON_PROPS.iconPlacement, visibleIf: { prop: 'hasIcon', is: true } },
        // antd's tabPlacement, written by the Tabs: a tab of a top or bottom bar stacks the row over the bar (the bar above it at the bottom); a left or right
        // one puts the bar on its edge beside the row.
        placement: { source: 'literal', type: 'enum', options: ['top', 'bottom', 'left', 'right'], default: 'top', nodes: [
            { key: 'root', field: 'layout', values: { top: 'vertical', bottom: 'vertical', left: 'horizontal', right: 'horizontal' } },
            { key: 'root', field: 'layoutReverse', values: { top: false, bottom: true, left: false, right: true } },
            { key: 'row', field: 'widthSizing', values: { top: 'hug', bottom: 'hug', left: 'fill', right: 'fill' } },
        ] },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Card: the card's padding (by Size) and the label's centring follow this prop; the card's look is the Type mode.
        card: { source: 'literal', type: 'boolean', default: false },
        // A tab of a left or right bar (antd: padding 8 x 24, the label centred).
        side: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'placement', is: 'left' }, { prop: 'placement', is: 'right' }] } } },
        // The label is centred in a card tab and in a side tab, at the start otherwise.
        rowCentred: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'card', is: true }, { prop: 'placement', is: 'left' }, { prop: 'placement', is: 'right' }] } }, node: { key: 'row', field: 'primaryAlign', values: { true: 'center', false: 'start' } } },
        cardActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'card', is: true }, { prop: 'active', is: true }] } } },
        // A card on another edge than the top rounds the corners away from the panes and leaves open the side that meets them (antd).
        cardBottom: cardAt('bottom'), cardLeft: cardAt('left'), cardRight: cardAt('right'),
        joinBottom: joinAt('top'), joinTop: joinAt('bottom'), joinRight: joinAt('left'), joinLeft: joinAt('right'),
    },
    // The badge: a count Badge in the tab's Size, there while Has badge is on.
    slots: [{ id: 'badge', name: 'Badge', description: 'A Badge after the label', holds: 'instance', min: 0, max: 1, accepts: ['antd-badge'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', parent: 'badgeBox', seed: [{ template: 'antd-badge', props: { type: 'count', count: 3 }, follow: { size: 'size' } }] }],
    tokens: {
        fromSize: ['textTypography', 'paddingX', 'paddingXCard', 'paddingXSide', 'paddingY', 'paddingYCard', 'paddingYSide', 'gap', 'gapRoot', 'iconSize', 'borderWidth'],
        fromVariant: ['bg-hover', 'fg', 'fg-hover', 'fg-active', 'fg-disabled', 'indicator', 'indicator-active'],
        // The fills and borders a persistent state swaps (active, card active) are Type tokens: a state's token must sit in the same collection as its base.
        fromType: ['bg', 'bg-active', 'bgCardActive', 'border', 'borderBottom','borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'radiusTopLeft', 'radiusTopRight', 'radiusBottomLeft', 'radiusBottomRight', 'radiusCard', 'radiusFlat', 'borderBottomWidthActive', 'indicatorHeight'],
    },
    tokenKinds: {
        textTypography: 'typography', paddingX: 'length', paddingXCard: 'length', paddingXSide: 'length', paddingY: 'length', paddingYCard: 'length', paddingYSide: 'length', gap: 'length', gapRoot: 'length', iconSize: 'length', indicatorHeight: 'length',
        radiusCard: 'length', radiusFlat: 'length', radiusTopLeft: 'length', radiusTopRight: 'length', radiusBottomLeft: 'length', radiusBottomRight: 'length',
        borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length', borderBottomWidthActive: 'length', borderWidth: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-active': 'color', bgCardActive: 'color', border: 'color', borderBottom: 'color', fg: 'color', 'fg-hover': 'color', 'fg-active': 'color', 'fg-disabled': 'color', indicator: 'color', 'indicator-active': 'color',
    },
    tokenRoles: {
        // The same type ladder as Button's label: the Size steps are the font size.
        textTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        // Card padding: antd's card padding (8 across at sm, 16 at md and up; 4 and 8 down, paddingY lg is 12 here, antd 11). Normal has none across.
        paddingX: 'padding-none',
        paddingXCard: spaceLadder([8, 8, 16, 16, 16]),
        paddingYCard: spaceLadder([4, 4, 8, 8, 12]),
        // antd's verticalItemPadding: paddingXS by paddingLG (8 x 24 at the middle Size).
        paddingXSide: spaceLadder([12, 16, 24, 24, 28]),
        paddingYSide: spaceLadder([4, 6, 8, 8, 12]),
        // The Type modes: a card has antd's border, fill and top radius; normal (the line tab) has none, and a card's ink bar is zero high.
        bg: { normal: 'transparent', card: 'bg-subtle' },
        border: { normal: 'transparent', card: 'border-secondary' },
        // Each side and corner is its own variable: a card has a 1px left, top and right border, no bottom border, and rounds its top two corners.
        borderLeftWidth: { normal: 'border-width-none', card: 'border-width' },
        borderTopWidth: { normal: 'border-width-none', card: 'border-width' },
        borderRightWidth: { normal: 'border-width-none', card: 'border-width' },
        radiusTopLeft: { normal: 'radius-none', card: 'radius-lg' },
        radiusTopRight: { normal: 'radius-none', card: 'radius-lg' },
        radiusBottomLeft: { normal: 'radius-none', card: 'radius-none' },
        radiusBottomRight: { normal: 'radius-none', card: 'radius-none' },
        // What a card on the bottom or a side swaps in: a rounded and a square corner.
        radiusCard: { normal: 'radius-none', card: 'radius-lg' },
        radiusFlat: { normal: 'radius-none', card: 'radius-none' },
        // The bar shows in both types (a card's bar sits at its bottom edge, over the baseline): the same height in each, 2px.
        indicatorHeight: 'tab-indicator-height',
        // The root's gap: -2, so the bar overlaps the row's bottom edge.
        gapRoot: 'gap-overlap-tab',
        // The bottom edge has no width in either mode: a card's bottom is the baseline's line, and the active one joins the content.
        // A card's bottom edge is its baseline's line (1px) while the tab is inactive; an active card on the top swaps it for the zero width (borderBottomWidthActive, joinBottom).
        borderBottomWidth: { normal: 'border-width-none', card: 'border-width' },
        borderBottomWidthActive: 'border-width-none',
        // The root's own stroke width is 1 in every mode: the sides (above) decide which edges show, the width makes the stroke exist.
        borderWidth: 'border-width',
        bgCardActive: 'bg',
        // The bottom edge is the border colour; an active card on the top takes it away (joinBottom: antd's active card joins the content). Line has no border width, so it does not show.
        borderBottom: 'border-secondary',
        paddingY: spaceLadder([8, 8, 12, 12, 16]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        'bg-hover': 'transparent',
        'bg-active': 'transparent',
        fg: 'fg-secondary',
        'fg-hover': 'fg',
        'fg-active': 'brand',
        'fg-disabled': 'fg-disabled',
        indicator: 'transparent',
        'indicator-active': 'brand',
    },
    // Active takes the brand text and the brand indicator; disabled is declared last, so it wins over active.
    // Card's padding is a persistent state (by Size); its border, fill, radius and ink bar are the Type mode. shortcut: a card's active bottom
    // border (antd hides it) is still drawn: one border colour per tab, no per-side colour token yet.
    persistentStates: {
        // A side tab takes antd's vertical padding; a card keeps its card padding on every edge (declared later, so it wins).
        side: { prop: 'side', tokens: { paddingX: 'paddingXSide', paddingY: 'paddingYSide' }, marker: true },
        card: { prop: 'card', tokens: { paddingX: 'paddingXCard', paddingY: 'paddingYCard' }, marker: true },
        active: { prop: 'active', tokens: { fg: 'fg-active', indicator: 'indicator-active', bg: 'bg-active' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
        // Active card: its own fill, over Card's and Active's (its selector has two attributes, so it wins by specificity, not by order).
        cardActive: { prop: 'cardActive', tokens: { bg: 'bgCardActive' } },
        // A card on the bottom or a side rounds the corners away from the panes and keeps its bottom edge; an active card opens the side that meets the panes.
        cardBottom: { prop: 'cardBottom', marker: true, tokens: { radiusTopLeft: 'radiusFlat', radiusTopRight: 'radiusFlat', radiusBottomLeft: 'radiusCard', radiusBottomRight: 'radiusCard' } },
        cardLeft: { prop: 'cardLeft', marker: true, tokens: { radiusTopRight: 'radiusFlat', radiusBottomLeft: 'radiusCard' } },
        cardRight: { prop: 'cardRight', marker: true, tokens: { radiusTopLeft: 'radiusFlat', radiusBottomRight: 'radiusCard' } },
        joinBottom: { prop: 'joinBottom', marker: true, tokens: { borderBottom: 'bg', borderBottomWidth: 'borderBottomWidthActive' } },
        joinTop: { prop: 'joinTop', marker: true, tokens: { borderTopWidth: 'borderBottomWidthActive' } },
        joinRight: { prop: 'joinRight', marker: true, tokens: { borderRightWidth: 'borderBottomWidthActive' } },
        joinLeft: { prop: 'joinLeft', marker: true, tokens: { borderLeftWidth: 'borderBottomWidthActive' } },
    },
    previewStates: {
        hover: { fg: 'fg-hover', bg: 'bg-hover' },
    },
    statePseudo: { side: '[data-side]', card: '[data-card]', active: '[data-active]', cardActive: '[data-card-active]', cardBottom: '[data-card-bottom]', cardLeft: '[data-card-left]', cardRight: '[data-card-right]', joinBottom: '[data-join-bottom]', joinTop: '[data-join-top]', joinRight: '[data-join-right]', joinLeft: '[data-join-left]', disabled: ':disabled', hover: ':hover' },
    // One of the tabs is the selected one: a click selects this tab and deselects the others in its box (Play), the way the Behavior tab's toggle does.
    // Closing takes the tab out of the bar (Play); the canvas keeps it.
    press: [{ slot: 'closer', dismiss: true }],
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected', slide: 'indicator' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        // antd's line tab: the row holds the padding (across and up and down), and the bar spans the whole tab at its bottom edge (on the baseline).
        // The bar overlaps the row's bottom edge (the root's gap is -2), so the bar is drawn over the tab's box.
        root: { gap: 'gapRoot' },
        // The tab box is the row: its fill, border and corners are the row's, and its padding is the row's.
        row: {
            gap: 'gap', paddingX: 'paddingX', paddingY: 'paddingY', fill: 'bg', stroke: 'border', strokeBottom: 'borderBottom',
            strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth',
            radiusTopLeft: 'radiusTopLeft', radiusTopRight: 'radiusTopRight', radiusBottomLeft: 'radiusBottomLeft', radiusBottomRight: 'radiusBottomRight',
        },
        label: { fill: 'fg', typography: 'textTypography' },
        ...ICON_DISPLAY,
        indicator: { fill: 'indicator', height: 'indicatorHeight' },
        sideIndicator: { fill: 'indicator', width: 'indicatorHeight' },
        close: { size: 'iconSize' },
    },
    events: [],
};
