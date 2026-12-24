import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Result (antd Result): the page that says how an action ended. A centred column: the status icon (success, info, warning, error; 404, 403 and 500 draw no
// illustration, the user's decision of 2026-12-24), the title, the sub title, the extra actions (Buttons) and an optional content box under them. Status is a
// literal enum as antd names it; its colour is a marker state per status. Size is the five Midas steps (antd has one size): padding, gaps, icon and text styles.

/** antd's statuses, in its order. */
export const RESULT_STATUSES = ['success', 'error', 'info', 'warning', '404', '403', '500'];
/** The statuses that draw an icon, and the preset each takes its colour from (antd's error colour is the danger palette). */
const ICON_STATUSES = { success: 'success', error: 'danger', info: 'info', warning: 'warning' };
const cap = s => s[0].toUpperCase() + s.slice(1);
/** The statuses whose colour is a marker: info is the base colour, so it needs none (a marker of it would win over the others in the preview of the rest). */
const MARKED = Object.keys(ICON_STATUSES).filter(s => s !== 'info');

/** @type {TemplateSchema} */
export const RESULT = {
    id: 'antd-result',
    name: 'Result',
    primarySlot: 'title',
    sampleProps: { title: 'Successfully Purchased Cloud Server ECS!' },
    // A non-interactive block: no disabled state.
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'icon', kind: 'icon', optional: true, managed: true },
        // The title over the sub title, closer to each other than to the rest.
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'title', fill: true, align: 'center', shownWhen: { prop: 'title', empty: false } },
        { id: 'subTitle', name: 'Sub title', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'description', fill: true, align: 'center', shownWhen: { prop: 'subTitle', empty: false } },
        { id: 'extraBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'hasExtra', is: true } },
        // antd's children: a filled box under the actions, holding anything.
        { id: 'contentBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, fill: true, shownWhen: { prop: 'hasContent', is: true } },
    ],
    icons: [{ show: 'iconShown', slot: 'icon', component: 'icon', label: 'Icon', role: { prop: 'status', map: Object.fromEntries(Object.keys(ICON_STATUSES).map(s => [s, `alert${cap(s)}`])) }, tokens: { colour: 'icon', disabledColour: 'icon', size: 'iconSize' } }],
    slots: [
        { id: 'extra', name: 'Extra', description: 'The actions under the text', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, start: 1, showEmpty: true, layout: 'horizontal', box: 'extraBox',
            seed: [{ template: 'button', props: { label: 'Go Console' }, modes: { variant: 'solid', color: 'primary' }, follow: { size: 'size' } }, { template: 'button', props: { label: 'Buy Again' }, follow: { size: 'size' } }] },
        { id: 'content', name: 'Content', description: 'What the result says more, in a filled box', holds: 'content', min: 0, showEmpty: true, layout: 'vertical', fillCounter: true, parent: 'contentBox' },
    ],
    rootLayout: 'vertical',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 640,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        status: { source: 'literal', type: 'enum', options: RESULT_STATUSES, default: 'info' },
        ...Object.fromEntries(MARKED.map(s => [`is${cap(s)}`, { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: s } } }])),
        // An icon stands only above the four statuses that have one.
        iconShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { any: Object.keys(ICON_STATUSES).map(s => ({ prop: 'status', is: s })) } } },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'iconShown', is: true }, remembered: true },
        title: { source: 'literal', type: 'string', default: 'Your operation has been executed', node: { key: 'title', field: 'text' } },
        subTitle: { source: 'literal', type: 'string', default: '', node: { key: 'subTitle', field: 'text' } },
        hasExtra: { source: 'literal', type: 'boolean', default: true },
        hasContent: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'textGap', 'extraGap', 'contentPaddingX', 'contentPaddingY', 'iconSize', 'titleTypography', 'descriptionTypography', 'icon', ...MARKED.map(s => `icon-${s}`), 'fg', 'fg-secondary', 'content-bg'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', textGap: 'length', extraGap: 'length', contentPaddingX: 'length', contentPaddingY: 'length', iconSize: 'length',
        titleTypography: 'typography', descriptionTypography: 'typography',
        icon: 'color', ...Object.fromEntries(MARKED.map(s => [`icon-${s}`, 'color'])), fg: 'color', 'fg-secondary': 'color', 'content-bg': 'color',
    },
    // antd at the middle step: padding 48 / 32, the icon 72 and 24 above the title, the title 24 px, 8 between the title and the sub title, 24 above the actions
    // (8 between them) and above the content (24 / 40 inside it).
    tokenRoles: {
        paddingY: spaceLadder([24, 32, 48, 56, 64]),
        paddingX: spaceLadder([16, 24, 32, 40, 48]),
        gap: spaceLadder([12, 16, 24, 28, 32]),
        textGap: spaceLadder([4, 6, 8, 10, 12]),
        extraGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        contentPaddingY: spaceLadder([12, 16, 24, 28, 32]),
        contentPaddingX: spaceLadder([20, 28, 40, 48, 56]),
        iconSize: spaceLadder([40, 56, 72, 96, 120]),
        titleTypography: roleLadder(['heading-5', 'heading-4', 'heading-3', 'heading-2', 'heading-1']),
        descriptionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        icon: presetRole('info', 'solid'),
        ...Object.fromEntries(MARKED.map(s => [`icon-${s}`, presetRole(ICON_STATUSES[s], 'solid')])),
        fg: 'fg',
        'fg-secondary': 'fg-secondary',
        'content-bg': 'bg-subtle',
    },
    // The status's colour: a marker per status, none a state the instance is in.
    persistentStates: Object.fromEntries(MARKED.map(s => [`is${cap(s)}`, { prop: `is${cap(s)}`, tokens: { icon: `icon-${s}` }, marker: true }])),
    previewStates: {},
    statePseudo: Object.fromEntries(MARKED.map(s => [`is${cap(s)}`, `[data-is-${s}]`])),
    parts: [],
    playOnly: [],
    display: {
        root: { paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        icon: { size: 'iconSize' },
        textBox: { gap: 'textGap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        subTitle: { fill: 'fg-secondary', typography: 'descriptionTypography' },
        extraBox: { gap: 'extraGap' },
        contentBox: { fill: 'content-bg', paddingX: 'contentPaddingX', paddingY: 'contentPaddingY' },
    },
    events: [],
};
