import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Search (antd Input.Search): an Input joined to its search button, as antd builds it (an Input and a Button in one compact bar: they overlap by a border width and
// the corners where they meet are square, Space Compact's `joint`). The button is always there: a default one with the search glyph, and with enterButton the
// primary one (antd's enterButton). The placeholder, the clear icon and the disabled state reach the Input, loading the button (its spinner), the Size both.
// The export reports onSearch.

/** The button's look by enterButton: the default outlined one, or antd's primary enter button. */
const ENTER_VARIANT = { true: 'solid', false: 'outlined' };
const ENTER_COLOR = { true: 'primary', false: 'default' };

/** @type {TemplateSchema} */
export const SEARCH = {
    id: 'antd-search',
    name: 'Search Field',
    element: { tag: 'span', attrs: { role: 'search' }, blockClickProps: [] },
    anatomy: [
        { id: 'searchBar', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'stretch', fill: true, joint: true },
    ],
    // The Input and the button meet as Space Compact's items do (the Input's own box is its root).
    joint: { box: 'searchBar', inner: [] },
    // antd's onSearch (the export): Enter in the field or a press on the button, nothing while loading.
    search: 'onSearch',
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        placeholder: { source: 'literal', type: 'string', default: 'Search' },
        allowClear: { source: 'literal', type: 'boolean', default: false },
        enterButton: { source: 'literal', type: 'boolean', default: false },
        loading: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'content', name: 'Content', description: 'The Input and its search button', holds: 'instance', accepts: ['input', 'icon-button', 'button'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', box: 'searchBar',
            seed: [
                { template: 'input', follow: { size: 'size' }, fill: true },
                { template: 'icon-button', icon: 'search', follow: { size: 'size' } },
            ],
            propagate: {
                placeholder: 'placeholder',
                allowClear: 'allowClear',
                // Mapped entries reach every component of the bar: the button's look, its spinner, and both disabled.
                enterButton: { prop: 'variant', map: ENTER_VARIANT, only: ['icon-button', 'button'] },
                enterColor: { from: 'enterButton', prop: 'color', map: ENTER_COLOR, only: ['icon-button', 'button'] },
                loading: { prop: 'loading', map: { true: true, false: false } },
                disabled: { prop: 'disabled', map: { true: true, false: false } },
            },
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: 'gap-overlap' },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { searchBar: { gap: 'gap' } },
    events: [],
};
