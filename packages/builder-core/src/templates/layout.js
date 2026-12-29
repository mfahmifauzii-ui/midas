/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Layout (antd Layout): the page shell, only four slots: the header across the top, a row with the sider (a Menu, on the left or the right) and the content, and the
// footer across the bottom.
// Each slot takes its own template (PageHeader or a Menu, Menu, Content or a nested Layout, Footer) and starts with the first; the header, the sider and the footer are shown by a switch (a hidden one has
// no layer). The sider is antd's Layout.Sider: its Sider Theme (light | dark, antd's default dark) is its fill and the Menu's Theme, and its logo slot (Show logo) holds the
// app's logo or name above the Menu (the side navigation; it replaces the SideNavbar). Every other look is its parts'. `collapsed` is antd Sider's: its Menu folds to its
// icons (the Menu's inlineCollapsed). `stickyHeader` is antd's fixed header. `collapsible` draws antd's trigger bar; a click folds the sider in Play (sider.js) and in the export.

/** A part of the shell: a container that exists while its switch is on. */
const container = (id, prop, extra = {}) => ({ id, kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop, is: true }, ...extra });
/** The slot of a part: one instance of its own template, seeded when the instance is created; it fills its container's width. */
const part = (id, name, template, parent, extra = {}) => ({
    id, name, description: `The ${name}`, holds: 'instance', accepts: [template].flat(), onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, parent, seed: [{ template: [template].flat()[0] }], seedOnCreate: true, ...extra,
});

/** @type {TemplateSchema} */
export const LAYOUT = {
    id: 'antd-layout',
    name: 'Layout',
    element: { sider: { box: 'siderBox', slot: 'sider', trigger: 'triggerBox', width: 80, openWidth: 240 }, tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        container('headerBox', 'hasHeader', { fill: true }),
        { id: 'bodyBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // The sider stands as tall as the row (antd's Sider stretches).
        container('siderBox', 'hasSider', { parent: 'bodyBox', fillV: true }),
        // The sider's logo above its Menu, while Show logo is on.
        { id: 'logoBox', kind: 'frame', parent: 'siderBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, fill: true, shownWhen: { prop: 'hasLogo', is: true } },
        // The Menu's own box fills the sider, so the trigger stands at its foot.
        { id: 'menuBox', kind: 'frame', parent: 'siderBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fillV: true },
        { id: 'triggerBox', kind: 'frame', parent: 'siderBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, fill: true, shownWhen: { prop: 'collapsible', is: true } },
        { id: 'chevron', kind: 'icon', parent: 'triggerBox', optional: true, managed: true },
        { id: 'mainBox', kind: 'frame', parent: 'bodyBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        container('footerBox', 'hasFooter', { fill: true }),
    ],
    icons: [
        { show: 'collapsible', slot: 'chevron', component: 'chevronIcon', label: 'Trigger icon', role: { prop: 'triggerPointsRight', map: { true: 'chevronRight', false: 'chevronLeft' } }, tokens: { colour: 'triggerFg', disabledColour: 'triggerFg', size: 'triggerIcon' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 1200,
    props: {
        hasHeader: { source: 'literal', type: 'boolean', default: true },
        // Light by default (it inherits); dark is antd's Layout.Header: the header takes the Semantic collection's Dark mode, so its title, breadcrumb and actions follow.
        headerTheme: { source: 'literal', type: 'enum', options: ['light', 'dark'], labels: { light: 'Light', dark: 'Dark' }, default: 'light', control: 'segmented', visibleIf: { prop: 'hasHeader', is: true } },
        stickyHeader: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'hasHeader', is: true } },
        hasSider: { source: 'literal', type: 'boolean', default: true },
        siderTheme: { source: 'variable', collection: 'Sider Theme', modes: ['light', 'dark'], defaultMode: 'dark' },
        // antd's Sider written before or after the Content.
        siderPosition: { source: 'literal', type: 'enum', options: ['left', 'right'], labels: { left: 'Left', right: 'Right' }, default: 'left', control: 'segmented', visibleIf: { prop: 'hasSider', is: true }, nodes: [{ key: 'bodyBox', field: 'layoutReverse', values: { left: false, right: true } }] },
        hasLogo: { source: 'literal', type: 'boolean', default: true, visibleIf: { prop: 'hasSider', is: true } },
        collapsed: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'hasSider', is: true } },
        // antd's collapsible Sider: a trigger under the Menu, its arrow pointing the way it would fold.
        collapsible: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'hasSider', is: true } },
        chevronIcon: { source: 'literal', type: 'iconComponent', default: null },
        triggerPointsRight: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ all: [{ prop: 'collapsed', is: true }, { prop: 'siderPosition', is: 'left' }] }, { all: [{ prop: 'collapsed', is: false }, { prop: 'siderPosition', is: 'right' }] }] } } },
        hasFooter: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        // antd's top navigation: the header takes a Menu in place of the PageHeader, which then lies across it in the header's theme.
        part('header', 'PageHeader', ['antd-page-header', 'antd-menu'], 'headerBox', { shownWhen: { prop: 'hasHeader', is: true }, themeBy: 'headerTheme', propagate: { across: { value: 'horizontal', prop: 'mode', only: ['antd-menu'] }, headerTheme: { prop: 'menuTheme', map: { light: 'light', dark: 'dark' }, only: ['antd-menu'] } } }),
        // It starts with a placeholder rectangle (antd's demo logo: a 32 high bar across the sider, a lighter shade of its fill) for the designer to replace.
        { id: 'logo', name: 'Logo', description: "The app's logo or name above the menu", holds: 'content', min: 0, showEmpty: true, layout: 'horizontal', fill: true, parent: 'logoBox', seedOnCreate: true, seed: [{ shape: 'rect', name: 'Logo placeholder', h: 'logoHeight', fill: 'logoPlaceholder', radius: 'logoRadius' }] },
        part('sider', 'Sider', 'antd-menu', 'menuBox', { shownWhen: { prop: 'hasSider', is: true }, fill: false, fillCounter: false, seed: [{ template: 'antd-menu', follow: { menuTheme: 'siderTheme' } }], propagate: { collapsed: 'inlineCollapsed' } }),
        // A Layout in the content is antd's nesting: with the outer header and footer off, its sider stands the full height.
        part('content', 'Content', ['antd-content', 'antd-layout'], 'mainBox'),
        part('footer', 'Footer', 'antd-footer', 'footerBox', { shownWhen: { prop: 'hasFooter', is: true } }),
    ],
    tokens: { fromSiderTheme: ['siderBg', 'logoPadding', 'logoHeight', 'logoRadius', 'logoPlaceholder', 'triggerFg', 'triggerHeight', 'triggerIcon'] },
    tokenKinds: { siderBg: 'color', logoPadding: 'length', logoHeight: 'length', logoRadius: 'length', logoPlaceholder: 'color', triggerFg: 'color', triggerHeight: 'length', triggerIcon: 'length' },
    // antd's Layout.Sider: its dark fill is the dark Menu's, so the logo and the menu read as one panel.
    tokenRoles: { siderBg: { light: 'bg', dark: 'brand-active', default: 'brand-active' }, logoPadding: 'space-16', logoHeight: 'space-32', logoRadius: 'radius', logoPlaceholder: { light: 'bg-subtle', dark: 'brand', default: 'brand' }, triggerFg: { light: 'fg', dark: 'solid-text', default: 'solid-text' }, triggerHeight: 'space-48', triggerIcon: 'icon-md' },
    persistentStates: { stickyHeader: { prop: 'stickyHeader', tokens: {}, marker: true } },
    previewStates: {},
    statePseudo: { stickyHeader: '[data-sticky-header]' },
    // antd's fixed header: the Layout scrolls on its own (it needs a height) and the header sticks to its top.
    sticky: { box: 'headerBox', when: 'stickyHeader' },
    parts: [],
    playOnly: [{ id: 'stickyHeader', reason: 'scrolling: the canvas draws the whole page, so the header is where it is' }],
    display: {
        siderBox: { fill: 'siderBg' },
        triggerBox: { height: 'triggerHeight' },
        chevron: { size: 'triggerIcon' },
        logoBox: { paddingX: 'logoPadding', paddingY: 'logoPadding' },
    },
    // antd's full height sider is a Layout in a Layout: Generate Design System makes one beside the demo.
    examples: [{ name: 'Full Sider', props: { hasHeader: false, hasFooter: false }, nest: { slot: 'content', props: { hasSider: false } } }],
    events: [],
};
