import { ellipsisCopy, typographyBase, withEllipsisCopy } from './typography-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Paragraph (antd Typography.Paragraph): a block of text that wraps in its width. Everything of Text, and: ellipsis (the text is clamped to its rows)
// with an optional expand control (a text that a click turns into the whole text, while Play and the export keep the state), and copyable (a copy icon, an icon slot the
// designer picks, that puts the text on the clipboard). The expand control and the copy icon are layers made while their prop is on and removed while it is off. Both take a
// hover colour (Play and the export; the canvas is static). Editable is not built. Ant Design structure only; every value is a token.

const base = typographyBase({ dimension: 'size' });

const ICON_SIZES = { xs: 'icon-xs', sm: 'icon-sm', md: 'icon-md', lg: 'icon-lg', xl: 'icon-xl', default: 'icon-md' };

/** @type {TemplateSchema} */
export const PARAGRAPH = withEllipsisCopy({
    id: 'antd-paragraph',
    name: 'Paragraph',
    primarySlot: 'label',
    sampleProps: { label: 'Ant Design, a design language for background applications, is refined by Ant UED Team.' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [], editable: 'label' },
    anatomy: [{ ...base.anatomy.label, fill: true }],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: { ...base.props, ...base.literal, label: { ...base.literal.label, default: 'Ant Design, a design language for background applications, is refined by Ant UED Team.' } },
    tokens: base.tokens,
    tokenKinds: base.tokenKinds,
    tokenRoles: base.tokenRoles,
    persistentStates: base.persistentStates,
    previewStates: {},
    statePseudo: base.statePseudo,
    parts: [],
    playOnly: [],
    display: base.display,
    events: [],
}, ellipsisCopy({ group: 'fromSize', iconSizes: ICON_SIZES, rowsDefault: 2 }));
