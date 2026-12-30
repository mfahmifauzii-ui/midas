// What a component that holds others starts with in the docs: a small real screen put together from the library's own components.
// Elements are written `{ $: 'ExportName', ...props }`; the docs preview makes them, at any depth.
const el = ($, props = {}) => ({ $, ...props });
const full = { width: '100%' };

const primary = label => el('Button', { label, variant: 'solid', color: 'primary' });
const plain = label => el('Button', { label });
const field = (label, child, extra = {}) => el('FormItem', { label, children: child, style: full, ...extra });
const input = (placeholder, extra = {}) => el('Input', { placeholder, style: full, ...extra });
const select = (placeholder, labels) => el('Select', { placeholder, options: labels.map(l => ({ value: l.toLowerCase(), label: l })), style: full });
const item = (label, extra = {}) => el('MenuItem', { label, ...extra });
const avatar = label => el('Avatar', { label });

const stat = (title, value, extra = {}) => el('Col', { span: 8, children: el('Card', { header: false, style: full, body: el('Statistic', { title, value, ...extra }) }) });
const stats = el('Row', { gutter: 'medium', style: full, children: [stat('Active users', '112893'), stat('Revenue', '48200', { hasPrefix: true, prefixText: '$' }), stat('Conversion', '8.4', { hasSuffix: true, suffixText: '%' })] });
const members = el('Table', {
    style: full,
    columns: [{ title: 'Name', dataIndex: 'name' }, { title: 'Role', dataIndex: 'role' }, { title: 'City', dataIndex: 'city' }],
    dataSource: [{ key: 1, name: 'Ada', role: 'Designer', city: 'Bandung' }, { key: 2, name: 'Grace', role: 'Engineer', city: 'Jakarta' }, { key: 3, name: 'Alan', role: 'Product', city: 'Surabaya' }],
});
const signUp = [field('Full name', input('Ada Lovelace'), { required: true }), field('Email', input('ada@example.com'), { required: true })];
const search = el('SearchField', { style: { width: 240 }, children: [el('Input', { placeholder: 'Search' }), el('IconButton', { icon: el('SearchIcon') })] });

export const SCENES = {
    Layout: {
        header: el('PageHeader', { title: 'Dashboard', style: full, breadcrumb: el('Breadcrumb', { items: [{ key: 'home', title: 'Home' }, { key: 'dashboard', title: 'Dashboard' }] }), actions: primary('New report') }),
        sider: el('Menu', { menuTheme: 'dark', items: ['Dashboard', 'Projects', 'Team', 'Settings'].map((label, i) => ({ key: String(i), label })) }),
        content: el('Content', { style: full, children: [stats, members] }),
        footer: el('Footer', { style: full, children: 'Midas © 2026' }),
    },
    Form: {
        children: [
            ...signUp,
            field('Password', input('At least 8 characters', { kind: 'password' })),
            field('Role', select('Choose a role', ['Designer', 'Engineer', 'Product'])),
            field('Start date', el('DatePicker', { style: full })),
            field('Newsletter', el('Switch', { checked: true })),
            el('Checkbox', { label: 'I accept the terms' }),
        ],
        actions: [primary('Create account'), plain('Cancel')],
    },
    FormItem: { children: input('ada@example.com') },
    Card: {
        extraContent: el('Link', { children: 'View all', label: 'View all' }),
        body: [el('CardMeta', { title: 'Midas redesign', description: 'Design system and docs', avatar: avatar('M') }), el('Progress', { percent: 70, style: full })],
        action1: el('Button', { label: 'Edit', variant: 'text' }), action2: el('Button', { label: 'Share', variant: 'text' }), action3: el('Button', { label: 'Archive', variant: 'text' }),
    },
    CardMeta: { children: avatar('M') },
    Drawer: { body: [...signUp, field('Role', select('Choose a role', ['Designer', 'Engineer']))], footerContent: [plain('Cancel'), primary('Save')] },
    PageHeader: {
        breadcrumb: el('Breadcrumb', { items: [{ key: 'home', title: 'Home' }, { key: 'projects', title: 'Projects' }, { key: 'midas', title: 'Midas' }] }),
        actions: [plain('Export'), primary('New project')],
    },
    SectionHeader: { accessory: el('Tag', { label: 'Beta' }), actions: [plain('Cancel'), primary('Save')] },
    TableToolbar: { search, actions: primary('Add member'), filter: plain('Filter') },
    FilterBar: {
        presets: el('Segmented', { options: ['Day', 'Week', 'Month'].map(l => ({ value: l.toLowerCase(), label: l })) }),
        compare: el('Checkbox', { label: 'Compare' }), refresh: el('IconButton', { icon: el('SettingIcon') }),
        actions: primary('Export'),
    },
    Content: { children: [stats, members] },
    Footer: { children: el('Space', { size: 'lg', children: ['Docs', 'Changelog', 'Support'].map(label => el('Link', { label })) }) },
    DropdownMenu: { triggerContent: plain('Actions'), items: [item('Edit'), item('Duplicate'), item('Delete', { danger: true })] },
    Tooltip: { triggerContent: plain('Hover me') },
    Popover: { triggerContent: plain('Notification settings'), body: [el('Switch', { checked: true }), el('Checkbox', { label: 'Email me too', checked: true })], actionButtons: primary('Save') },
    Popconfirm: { triggerContent: el('Button', { label: 'Delete task', color: 'danger' }) },
    Profile: { avatar: avatar('A'), items: [item('My profile'), item('Settings'), item('Log out', { danger: true })] },
    ListItem: { avatar: avatar('A'), actions: el('Link', { label: 'Edit' }) },
    List: { items: [['Ada Lovelace', 'Designer'], ['Grace Hopper', 'Engineer'], ['Alan Turing', 'Product']].map(([title, description]) => el('ListItem', { title, description, hasAvatar: true, avatar: avatar(title[0]), style: full })) },
    Empty: { action: primary('Create project') },
    Result: { extra: [primary('Back to home'), plain('View order')] },
    GoalCard: { status: el('Tag', { label: 'On track', color: 'success' }), progress: el('Progress', { percent: 40, style: { width: 240 } }) },
    Descriptions: { extra: el('Link', { label: 'Edit' }) },
    Space: { children: [primary('Save'), plain('Preview'), plain('Cancel')] },
    Flex: { children: [primary('Save'), plain('Preview'), plain('Cancel')] },
    SpaceCompact: { children: [el('SpaceAddon', { text: 'https://' }), input('midas.design', { style: { width: 200 } }), primary('Go')] },
    Row: { children: ['Design', 'Build', 'Ship'].map(title => el('Col', { span: 8, children: el('Card', { title, style: full, body: 'Content' }) })) },
    Col: { children: el('Card', { title: 'Column', style: full, body: 'Content' }) },
};

/** Switches a scene needs on so its parts are drawn. The control still changes them. */
export const SCENE_STARTS = {
    Card: { extra: true, actions: true },
    TableToolbar: { hasSearch: true, hasActions: true, hasFilter: true },
    FilterBar: { withCompare: true, withRefresh: true },
    ListItem: { hasAvatar: true, hasActions: true, description: 'Description' },
    Empty: { hasAction: true },
    GoalCard: { withStatus: true },
    Profile: { showAvatar: true },
    CardMeta: { hasAvatar: true },
};

// ---- named cases (as antd names its examples by the job, not by the prop)
const submit = (label, extra = {}) => el('Button', { label, variant: 'solid', color: 'primary', htmlType: 'submit', ...extra });
const tag = (label, color) => el('Tag', { label, color });
const person = (key, name, email, status, role) => ({ key, name, email, status: tag(status, status === 'Active' ? 'success' : 'neutral'), role, action: el('Link', { label: 'Edit' }) });
const people = [person(1, 'Olivia Rhye', 'olivia@example.com', 'Active', 'Product Designer'), person(2, 'Phoenix Baker', 'phoenix@example.com', 'Inactive', 'Product Manager'), person(3, 'Lana Steiner', 'lana@example.com', 'Active', 'Frontend Developer')];
const peopleColumns = [{ title: 'Name', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' }, { title: 'Status', dataIndex: 'status' }, { title: 'Role', dataIndex: 'role' }, { title: 'Action', dataIndex: 'action' }];
const peopleTable = extra => ({ style: full, columns: peopleColumns, dataSource: people, ...extra });
const login = [field('Email', input('ada@example.com'), { required: true }), field('Password', input('Your password', { kind: 'password' }), { required: true })];
const scenario = (title, text, props) => ({ title, text, props });

export const SCENARIOS = {
    Form: [
        scenario('Login', 'Two fields, a remember-me box and one button.', { style: { width: 320 }, children: [...login, el('Checkbox', { label: 'Remember me', checked: true })], actions: submit('Sign in') }),
        scenario('Inline', 'Fields side by side, for a toolbar or a header.', { layout: 'inline', style: full, children: [field('Email', input('ada@example.com'), { style: { width: 220 } }), field('City', input('Bandung'), { style: { width: 180 } }), field('\u00a0', submit('Subscribe'), { style: { width: 'auto' } })] }),
        scenario('Horizontal', 'Labels beside the controls.', { layout: 'horizontal', style: { width: 480 }, children: signUp, actions: [submit('Register'), plain('Reset')] }),
    ],
    Table: [
        scenario('Members', 'Status as tags and a link to act on each row.', peopleTable()),
        scenario('Selection and pages', 'Rows are picked with checkboxes; the list is paged.', peopleTable({ rowSelection: {}, pagination: { pageSize: 2 } })),
        scenario('Loading', 'While the data is on its way.', peopleTable({ loading: true })),
    ],
    Card: [
        scenario('Figure', 'A number with its title.', { header: false, style: { width: 260 }, body: el('Statistic', { title: 'Monthly revenue', value: '48200', hasPrefix: true, prefixText: '$' }) }),
        scenario('Person', 'Who it is, with what can be done.', { header: false, actions: true, style: { width: 320 }, body: el('CardMeta', { title: 'Ada Lovelace', description: 'Product designer', avatar: avatar('A') }), action1: el('Button', { label: 'Message', variant: 'text' }), action2: el('Button', { label: 'Call', variant: 'text' }), action3: el('Button', { label: 'Profile', variant: 'text' }) }),
        scenario('Loading', 'The body waits for its data.', { title: 'Report', loading: true, skeleton: el('Skeleton', { type: 'paragraph', style: full }), style: { width: 320 } }),
    ],
    Layout: [
        scenario('Top navigation', 'No sider: the header carries the menu.', { hasSider: false, style: full, header: el('Menu', { mode: 'horizontal', items: ['Home', 'Products', 'Pricing'].map(label => ({ key: label, label })) }), content: el('Content', { style: full, children: stats }), footer: el('Footer', { style: full, children: 'Midas © 2026' }) }),
    ],
    Input: [
        scenario('With affixes', 'What the value always carries is written beside it.', { hasPrefix: true, prefixText: 'https://', hasSuffix: true, suffixText: '.com', placeholder: 'midas', style: { width: 320 } }),
        scenario('Counted', 'A limit the writer can see.', { showCount: true, maxLength: 40, placeholder: 'Project name', style: { width: 320 } }),
        scenario('Error', 'The status colours the field.', { status: 'error', value: 'ada@', style: { width: 320 } }),
    ],
    Alert: [
        scenario('With an action', 'A message that can be acted on.', { type: 'warning', label: 'Your trial ends in 3 days', description: true, descriptionText: 'Upgrade to keep your projects.', action: true, closable: true, children: plain('Upgrade'), style: { width: 480 } }),
        scenario('Banner', 'Across the top of a page.', { banner: true, type: 'info', label: 'Maintenance tonight at 22:00', closable: true, style: full }),
    ],
    Dialog: [
        scenario('Confirm a delete', 'Says what is lost before it happens.', { type: 'warning', title: 'Delete this project?', descriptionText: 'Its files are removed and cannot be restored.', okText: 'Delete' }),
        scenario('Done', 'Says it worked.', { type: 'success', title: 'Invite sent', descriptionText: 'They will get an email in a minute.', okText: 'Got it' }),
    ],
};
