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

// ---- named cases (as antd names its examples by the job, not by the prop), for components that hold other components
const submit = (label, extra = {}) => el('Button', { label, variant: 'solid', color: 'primary', htmlType: 'submit', ...extra });
const tag = (label, color) => el('Tag', { label, color });
const person = (key, name, email, status, role) => ({ key, name, email, status: tag(status, status === 'Active' ? 'success' : 'neutral'), role, action: el('Link', { label: 'Edit' }) });
const people = [person(1, 'Olivia Rhye', 'olivia@example.com', 'Active', 'Product Designer'), person(2, 'Phoenix Baker', 'phoenix@example.com', 'Inactive', 'Product Manager'), person(3, 'Lana Steiner', 'lana@example.com', 'Active', 'Frontend Developer')];
const peopleColumns = [{ title: 'Name', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' }, { title: 'Status', dataIndex: 'status' }, { title: 'Role', dataIndex: 'role' }, { title: 'Action', dataIndex: 'action' }];
const peopleTable = extra => ({ style: full, columns: peopleColumns, dataSource: people, ...extra });
const login = [field('Email', input('ada@example.com'), { required: true }), field('Password', input('Your password', { kind: 'password' }), { required: true })];
const scenario = (title, text, props) => ({ title, text, props });
const options = labels => labels.map(label => ({ value: label.toLowerCase(), label }));
const tabs = entries => entries.map(([label, children]) => ({ key: label, label, children }));

export const SCENARIOS = {
    Form: [
        scenario('Login', 'Two fields, a remember-me box and one button.', { style: { width: 320 }, children: [...login, el('Checkbox', { label: 'Remember me', checked: true })], actions: submit('Sign in') }),
        scenario('Inline', 'Fields side by side, for a toolbar or a header.', { layout: 'inline', style: full, children: [field('Email', input('ada@example.com'), { style: { width: 220 } }), field('City', input('Bandung'), { style: { width: 180 } }), field('\u00a0', submit('Subscribe'), { style: { width: 'auto' } })] }),
        scenario('Horizontal', 'Labels beside the controls.', { layout: 'horizontal', style: { width: 480 }, children: signUp, actions: [submit('Register'), plain('Reset')] }),
        scenario('Validation', 'Each field says what is wrong with it.', { layout: 'vertical', style: { width: 320 }, children: [field('Email', input('ada@example.com'), { name: 'email', rules: [{ required: true, message: 'Enter your email' }, { pattern: '.+@.+', message: 'That is not an email' }] }), field('Password', input('At least 8 characters', { kind: 'password' }), { name: 'password', rules: [{ required: true, message: 'Enter a password' }, { min: 8, message: 'At least 8 characters' }] })], actions: submit('Sign up') }),
    ],
    Table: [
        scenario('Members', 'Status as tags and a link to act on each row.', peopleTable()),
        scenario('Selection and pages', 'Rows are picked with checkboxes; the list is paged.', peopleTable({ rowSelection: {}, pagination: { pageSize: 2 } })),
        scenario('Loading', 'While the data is on its way.', peopleTable({ loading: true })),
        scenario('Sorting', 'A press on a heading orders the rows.', { style: full, columns: [{ title: 'Name', dataIndex: 'name', sorter: true }, { title: 'City', dataIndex: 'city', sorter: true }], dataSource: [{ key: 1, name: 'Grace', city: 'Jakarta' }, { key: 2, name: 'Ada', city: 'Surabaya' }, { key: 3, name: 'Alan', city: 'Bandung' }] }),
    ],
    Card: [
        scenario('Figure', 'A number with its title.', { header: false, style: { width: 260 }, body: el('Statistic', { title: 'Monthly revenue', value: '48200', hasPrefix: true, prefixText: '$' }) }),
        scenario('Person', 'Who it is, with what can be done.', { header: false, actions: true, style: { width: 320 }, body: el('CardMeta', { title: 'Ada Lovelace', description: 'Product designer', avatar: avatar('A') }), action1: el('Button', { label: 'Message', variant: 'text' }), action2: el('Button', { label: 'Call', variant: 'text' }), action3: el('Button', { label: 'Profile', variant: 'text' }) }),
        scenario('Loading', 'The body waits for its data.', { title: 'Report', loading: true, skeleton: el('Skeleton', { type: 'paragraph', style: full }), style: { width: 320 } }),
        scenario('With tabs', 'Several views of one subject.', { title: 'Project', header: true, style: { width: 360 }, tabList: [{ key: 'overview', label: 'Overview' }, { key: 'activity', label: 'Activity' }], body: el('Text', { label: 'Twelve tasks, three open.' }) }),
    ],
    Layout: [
        scenario('Top navigation', 'No sider: the header carries the menu.', { hasSider: false, style: full, header: el('Menu', { mode: 'horizontal', items: ['Home', 'Products', 'Pricing'].map(label => ({ key: label, label })) }), content: el('Content', { style: full, children: stats }), footer: el('Footer', { style: full, children: 'Midas © 2026' }) }),
    ],
    Dialog: [
        scenario('Confirm a delete', 'Says what is lost before it happens.', { type: 'warning', title: 'Delete this project?', descriptionText: 'Its files are removed and cannot be restored.', okText: 'Delete' }),
        scenario('Done', 'Says it worked.', { type: 'success', title: 'Invite sent', descriptionText: 'They will get an email in a minute.', okText: 'Got it' }),
    ],
    RadioGroup: [
        scenario('As buttons', 'A short choice on one line.', { optionType: 'button', buttonStyle: 'solid', options: options(['Day', 'Week', 'Month']), value: 'week' }),
        scenario('Stacked', 'One below the other when labels are long.', { direction: 'vertical', options: options(['Email me', 'Text me', 'Do not notify me']), value: 'email me' }),
    ],
    Tabs: [
        scenario('Sections', 'Parts of one page, one at a time.', { style: full, items: tabs([['Profile', 'Your name and photo.'], ['Billing', 'Cards and invoices.'], ['Team', 'Who can get in.']]) }),
        scenario('Cards', 'Tabs that read as documents.', { type: 'card', style: full, items: tabs([['Draft', 'Not yet published.'], ['Live', 'What visitors see.']]) }),
    ],
    Collapse: [
        scenario('Questions', 'Answers opened one at a time.', { accordion: true, style: full, items: [['billing', 'How am I billed?', 'Monthly, on the day you signed up.'], ['cancel', 'Can I cancel?', 'At any time, from Settings.'], ['seats', 'How do seats work?', 'One per person who edits.']].map(([key, label, children]) => ({ key, label, children })) }),
    ],
    Menu: [
        scenario('Side navigation', 'With a group that opens.', { style: { width: 260 }, items: [{ key: 'home', label: 'Home' }, { key: 'team', label: 'Team', children: [{ key: 'members', label: 'Members' }, { key: 'roles', label: 'Roles' }] }, { key: 'settings', label: 'Settings' }] }),
        scenario('Top navigation', 'Across the top of a page.', { mode: 'horizontal', style: full, items: ['Home', 'Products', 'Pricing', 'Docs'].map(label => ({ key: label, label })) }),
        scenario('Dark', 'For a side bar that stands apart.', { menuTheme: 'dark', style: { width: 260 }, items: [{ key: 'home', label: 'Home' }, { key: 'projects', label: 'Projects', extra: '12' }] }),
    ],
    AvatarGroup: [
        scenario('Team', 'Who is on it, the rest counted.', { maxCount: 3, children: ['A', 'G', 'L', 'M', 'T'].map(avatar) }),
    ],
    List: [
        scenario('Titled', 'A boxed list with its heading.', { bordered: true, header: 'Recent files', footer: '3 files', style: { width: 360 }, items: ['Brief.pdf', 'Logo.svg', 'Notes.md'].map(title => el('ListItem', { title, style: full })) }),
        scenario('Grid', 'Items side by side.', { columns: '3', style: full, items: ['Brief', 'Logo', 'Notes', 'Budget', 'Plan', 'Report'].map(title => el('ListItem', { title, style: full })) }),
    ],
    Profile: [
        scenario('Account menu', 'The person signed in.', { greeting: 'Ada Lovelace', role: 'Administrator', showAvatar: true, avatar: avatar('A'), items: [item('My profile'), item('Log out', { danger: true })] }),
    ],
    PageHeader: [
        scenario('Detail page', 'Title, path and the actions.', { title: 'Midas redesign', style: full, breadcrumb: el('Breadcrumb', { items: [{ key: 'p', title: 'Projects' }, { key: 'm', title: 'Midas' }] }), actions: [plain('Archive'), primary('Share')] }),
    ],
    SectionHeader: [
        scenario('Settings block', 'Names the fields under it.', { title: 'Billing', description: 'Cards and invoices.', actions: primary('Add card'), style: full }),
    ],
    Popover: [
        scenario('More to read', 'A short note with a title.', { title: 'Storage', description: '8 of 10 GB used.', trigger: 'click', triggerContent: plain('Details') }),
    ],
    DropdownMenu: [
        scenario('More actions', 'What does not fit on the bar.', { trigger: 'click', triggerContent: plain('More'), items: [item('Rename'), item('Move'), item('Delete', { danger: true })] }),
    ],
    TableToolbar: [
        scenario('Selection', 'What is picked, and what to do with it.', { title: 'Members', selectedText: '2 selected', hasActions: true, actions: primary('Invite'), style: full }),
    ],
    Drawer: [
        scenario('Edit a record', 'A form beside the list it came from.', { title: 'Edit member', footer: true, body: [field('Name', input('Grace Hopper')), field('Role', select('Choose a role', ['Designer', 'Engineer']))], footerContent: [plain('Cancel'), primary('Save')] }),
    ],
    Steps: [
        scenario('Checkout', 'Where the order is.', { current: 1, style: full, children: [['Cart', 'Items picked'], ['Address', 'Where it goes'], ['Payment', 'How it is paid']].map(([title, description]) => el('Step', { title, description })) }),
    ],
    Timeline: [
        scenario('Order history', 'What happened, newest last.', { items: [['Ordered', 'Monday, 09:10'], ['Packed', 'Monday, 15:40'], ['Shipped', 'Tuesday, 08:05']].map(([title, description]) => el('TimelineItem', { title, description })) }),
    ],
    CheckboxGroup: [
        scenario('Channels', 'Any number of them.', { direction: 'vertical', options: options(['Email', 'SMS', 'Push']), value: ['email', 'push'] }),
    ],
    Leaderboard: [
        scenario('Top sellers', 'Ranked by score.', { showRank: true, highlightTop: 3, style: { width: 360 }, children: [['Grace', 'Jakarta', '98'], ['Ada', 'Bandung', '91'], ['Alan', 'Surabaya', '87']].map(([name, detail, value], i) => el('LeaderboardEntry', { name, detail, value, rank: String(i + 1), showRank: true, highlighted: i < 3 })) }),
    ],
    Space: [
        scenario('Stacked', 'Even gaps down a column.', { orientation: 'vertical', children: [input('First name'), input('Last name'), primary('Continue')] }),
    ],
    SpaceCompact: [
        scenario('Address bar', 'Controls joined into one.', { children: [el('SpaceAddon', { text: 'https://' }), input('midas.design', { style: { width: 200 } }), primary('Go')] }),
    ],
    Flex: [
        scenario('Ends apart', 'A title on one side, its action on the other.', { justify: 'space-between', align: 'center', style: full, children: [el('Text', { label: 'Three members' }), primary('Invite')] }),
    ],
    Row: [
        scenario('Three columns', 'Equal shares with a gutter.', { gutter: 'medium', style: full, children: ['Design', 'Build', 'Ship'].map(title => el('Col', { span: 8, children: el('Card', { title, style: full, body: 'Content' }) })) }),
    ],
    Descriptions: [
        scenario('Record', 'Labels and what they hold.', { title: 'Member', bordered: true, column: 2, style: full, items: [['name', 'Name', 'Ada Lovelace'], ['role', 'Role', 'Designer'], ['city', 'City', 'Bandung'], ['since', 'Since', 'March 2024']].map(([key, label, children]) => ({ key, label, children })) }),
    ],
};
