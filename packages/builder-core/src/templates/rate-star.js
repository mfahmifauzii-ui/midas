import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rate Star (one star of antd's Rate): a single icon, antd's star yellow while it is filled and the split colour while it is empty. The Rate sets Filled by place (its
// value); the star itself has no text. Size is the five Midas steps (the star's size).

/** The star's colour follows Filled (a persistent state swaps the `fg` token). */
const STAR_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize' };

/** @type {TemplateSchema} */
export const RATE_STAR = {
    id: 'antd-rate-star',
    name: 'Rate Star',
    // The one icon is on every instance: there is no switch and no text.
    element: { tag: 'span', attrs: {}, blockClickProps: [] },
    anatomy: [{ id: 'star', kind: 'icon', managed: true, alwaysVisible: true }],
    icons: [{ slot: 'star', component: 'icon', role: 'star', label: 'Star', tokens: STAR_TOKENS }],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        icon: { source: 'literal', type: 'iconComponent', default: null },
        filled: { source: 'literal', type: 'boolean', default: false },
        // The pointer is over this star or a later one (Play): it shows as filled, previewing the rating a click would give.
        preview: { source: 'literal', type: 'boolean', default: false },
    },
    // antd: a 20 px star, #fadb14 (the warning colour) when filled, the split colour when empty.
    tokens: { fromSize: ['iconSize', 'fg', 'fg-filled'] },
    tokenKinds: { iconSize: 'length', fg: 'color', 'fg-filled': 'color' },
    tokenRoles: {
        iconSize: roleLadder(['icon-sm', 'icon-md', 'icon-lg', 'icon-xl', 'icon-xl']),
        fg: 'border-secondary',
        'fg-filled': 'preset-warning-solid',
    },
    persistentStates: { filled: { prop: 'filled', tokens: { fg: 'fg-filled' } }, preview: { prop: 'preview', tokens: { fg: 'fg-filled' } } },
    previewStates: {},
    statePseudo: { filled: '[data-filled]', preview: '[data-fill-preview]' },
    parts: [],
    playOnly: [],
    display: { star: { size: 'iconSize' } },
    events: [],
};
