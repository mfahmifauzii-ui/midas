/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Layout (antd Layout): the page shell, only four slots: the header across the top, a row with the sider (a Menu) and the content, and the footer across the bottom.
// Each slot takes its own template (PageHeader, Menu, Content, Footer) and starts with one; the header, the sider and the footer are shown by a switch (a hidden one has
// no layer). The sider is antd's Layout.Sider: its Sider Theme (light | dark, antd's default dark) is its fill and the Menu's Theme, and its logo slot (Show logo) holds the
// app's logo or name above the Menu (the side navigation; it replaces the SideNavbar). Every other look is its parts'. Not built: the collapsing sider.

/** A part of the shell: a container that exists while its switch is on. */
const container = (id, prop, extra = {}) => ({ id, kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop, is: true }, ...extra });
/** The slot of a part: one instance of its own template, seeded when the instance is created; it fills its container's width. */
const part = (id, name, template, parent, extra = {}) => ({
    id, name, description: `The ${name}`, holds: 'instance', accepts: [template], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, parent, seed: [{ template }], seedOnCreate: true, ...extra,
});

/** @type {TemplateSchema} */
export const LAYOUT = {
    id: 'antd-layout',
    name: 'Layout',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        container('headerBox', 'hasHeader', { fill: true }),
        { id: 'bodyBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        container('siderBox', 'hasSider', { parent: 'bodyBox' }),
        // The sider's logo above its Menu, while Show logo is on.
        { id: 'logoBox', kind: 'frame', parent: 'siderBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, fill: true, shownWhen: { prop: 'hasLogo', is: true } },
        { id: 'mainBox', kind: 'frame', parent: 'bodyBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        container('footerBox', 'hasFooter', { fill: true }),
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 1200,
    props: {
        hasHeader: { source: 'literal', type: 'boolean', default: true },
        hasSider: { source: 'literal', type: 'boolean', default: true },
        siderTheme: { source: 'variable', collection: 'Sider Theme', modes: ['light', 'dark'], defaultMode: 'dark' },
        hasLogo: { source: 'literal', type: 'boolean', default: true, visibleIf: { prop: 'hasSider', is: true } },
        hasFooter: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        part('header', 'PageHeader', 'antd-page-header', 'headerBox', { shownWhen: { prop: 'hasHeader', is: true } }),
        { id: 'logo', name: 'Logo', description: "The app's logo or name above the menu", holds: 'content', min: 0, showEmpty: true, layout: 'horizontal', parent: 'logoBox' },
        part('sider', 'Sider', 'antd-menu', 'siderBox', { shownWhen: { prop: 'hasSider', is: true }, fillCounter: false, seed: [{ template: 'antd-menu', follow: { menuTheme: 'siderTheme' } }] }),
        part('content', 'Content', 'antd-content', 'mainBox'),
        part('footer', 'Footer', 'antd-footer', 'footerBox', { shownWhen: { prop: 'hasFooter', is: true } }),
    ],
    tokens: { fromSiderTheme: ['siderBg', 'logoPadding'] },
    tokenKinds: { siderBg: 'color', logoPadding: 'length' },
    // antd's Layout.Sider: its dark fill is the dark Menu's, so the logo and the menu read as one panel.
    tokenRoles: { siderBg: { light: 'bg', dark: 'brand-active', default: 'brand-active' }, logoPadding: 'space-16' },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        siderBox: { fill: 'siderBg' },
        logoBox: { paddingX: 'logoPadding', paddingY: 'logoPadding' },
    },
    events: [],
};
