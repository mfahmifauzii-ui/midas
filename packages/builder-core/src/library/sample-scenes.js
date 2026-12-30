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
    Button: [
        scenario('Form actions', 'The one action that matters.', { variant: 'solid', color: 'primary', label: 'Save changes' }),
        scenario('Destructive', 'Red for what cannot be undone.', { variant: 'solid', color: 'danger', label: 'Delete project' }),
        scenario('Busy', 'While the request is on its way.', { variant: 'solid', color: 'primary', loading: true, label: 'Saving' }),
    ],
    Tag: [
        scenario('Status', 'A state said in one word.', { color: 'success', label: 'Published' }),
        scenario('Removable', 'A filter the reader can take off.', { closable: true, label: 'Design' }),
    ],
    Select: [
        scenario('Single', 'One choice from a short list.', { placeholder: 'Choose a role', options: options(['Designer', 'Engineer', 'Product']), style: { width: 280 } }),
        scenario('Several', 'Choices shown as tags.', { mode: 'multiple', placeholder: 'Add people', options: options(['Ada', 'Grace', 'Alan']), value: ['ada', 'grace'], style: { width: 320 } }),
        scenario('Searchable', 'Type to narrow a long list.', { showSearch: true, allowClear: true, placeholder: 'Find a city', options: options(['Bandung', 'Jakarta', 'Surabaya', 'Yogyakarta']), style: { width: 280 } }),
        scenario('Grouped options', 'Choices under their headings.', { placeholder: 'Choose a city', options: [{ value: 'java', label: 'Java', options: options(['Bandung', 'Surabaya']) }, { value: 'bali', label: 'Bali', options: options(['Denpasar']) }], style: { width: 280 } }),
        scenario('Tags', 'Pick from the list or type a new one.', { mode: 'tags', placeholder: 'Add labels', options: options(['Design', 'Bug', 'Docs']), value: ['design'], style: { width: 320 } }),
    ],
    RadioGroup: [
        scenario('As buttons', 'A short choice on one line.', { optionType: 'button', buttonStyle: 'solid', options: options(['Day', 'Week', 'Month']), value: 'week' }),
        scenario('Stacked', 'One below the other when labels are long.', { direction: 'vertical', options: options(['Email me', 'Text me', 'Do not notify me']), value: 'email me' }),
    ],
    Segmented: [
        scenario('View switch', 'The same data, shown another way.', { options: options(['List', 'Board', 'Calendar']) }),
    ],
    Tabs: [
        scenario('Sections', 'Parts of one page, one at a time.', { style: full, items: tabs([['Profile', 'Your name and photo.'], ['Billing', 'Cards and invoices.'], ['Team', 'Who can get in.']]) }),
        scenario('Cards', 'Tabs that read as documents.', { type: 'card', style: full, items: tabs([['Draft', 'Not yet published.'], ['Live', 'What visitors see.']]) }),
    ],
    Collapse: [
        scenario('Questions', 'Answers opened one at a time.', { accordion: true, style: full, items: [['billing', 'How am I billed?', 'Monthly, on the day you signed up.'], ['cancel', 'Can I cancel?', 'At any time, from Settings.'], ['seats', 'How do seats work?', 'One per person who edits.']].map(([key, label, children]) => ({ key, label, children })) }),
    ],
    Tree: [
        scenario('Files', 'Folders inside folders, picked with boxes.', { checkable: true, showLine: true, defaultExpandAll: true, treeData: [{ key: 'src', title: 'src', children: [{ key: 'app', title: 'App.tsx' }, { key: 'ui', title: 'ui', children: [{ key: 'button', title: 'Button.tsx' }] }] }, { key: 'readme', title: 'README.md' }] }),
        scenario('Directory', 'Read as a file browser.', { directory: true, defaultExpandAll: true, style: { width: 260 }, treeData: [{ key: 'docs', title: 'docs', children: [{ key: 'roadmap', title: 'roadmap.md' }, { key: 'parity', title: 'parity.md' }] }, { key: 'license', title: 'LICENSE' }] }),
    ],
    Menu: [
        scenario('Side navigation', 'With a group that opens.', { style: { width: 260 }, items: [{ key: 'home', label: 'Home' }, { key: 'team', label: 'Team', children: [{ key: 'members', label: 'Members' }, { key: 'roles', label: 'Roles' }] }, { key: 'settings', label: 'Settings' }] }),
        scenario('Top navigation', 'Across the top of a page.', { mode: 'horizontal', style: full, items: ['Home', 'Products', 'Pricing', 'Docs'].map(label => ({ key: label, label })) }),
        scenario('Dark', 'For a side bar that stands apart.', { menuTheme: 'dark', style: { width: 260 }, items: [{ key: 'home', label: 'Home' }, { key: 'projects', label: 'Projects', extra: '12' }] }),
    ],
    Result: [
        scenario('Success', 'The job is done; say what comes next.', { status: 'success', title: 'Payment received', subTitle: 'A receipt is on its way to your inbox.', hasExtra: true, extra: [submit('Go to orders')] }),
        scenario('Not found', 'A page that is not there.', { status: '404', title: 'Page not found', subTitle: 'It may have moved.', hasExtra: true, extra: [submit('Back to home')] }),
    ],
    Empty: [
        scenario('First use', 'Nothing yet, and how to start.', { description: 'No projects yet', hasAction: true, action: submit('New project') }),
        scenario('No match', 'A search that found nothing.', { description: 'No results for this search' }),
    ],
    Progress: [
        scenario('Upload', 'Work that is under way.', { percent: 62, status: 'active', style: { width: 320 } }),
        scenario('Failed', 'Where it stopped.', { percent: 40, status: 'exception', style: { width: 320 } }),
        scenario('Quota', 'How much is used.', { type: 'dashboard', percent: 78 }),
        scenario('Steps', 'Done in pieces.', { steps: 5, percent: 60, style: { width: 320 } }),
        scenario('Two parts', 'What is finished, inside what is under way.', { percent: 70, success: { percent: 30 }, style: { width: 320 } }),
    ],
    Statistic: [
        scenario('Money', 'With its unit and two decimals.', { title: 'Balance', value: '112893.5', precision: 2, hasPrefix: true, prefixText: '$' }),
        scenario('Countdown', 'Time left.', { title: 'Offer ends in', value: '7200', timer: 'countdown' }),
    ],
    Badge: [
        scenario('Unread', 'A count over what it counts.', { hasChildren: true, count: 5, children: avatar('A') }),
        scenario('State', 'A dot with its word.', { type: 'status', status: 'success', hasText: true, label: 'Online' }),
        scenario('Over the limit', 'A large count is cut short.', { hasChildren: true, count: 120, children: avatar('M') }),
    ],
    Avatar: [
        scenario('Initials', 'When there is no photo.', { label: 'AL', color: 'primary' }),
    ],
    Spin: [
        scenario('With words', 'Say what is being waited for.', { tip: 'Loading the report' }),
    ],
    InputNumber: [
        scenario('Quantity', 'Buttons on both sides.', { mode: 'spinner', value: '2', min: 1, max: 10 }),
        scenario('Price', 'With its currency.', { hasPrefix: true, prefixText: '$', value: '49', precision: 2, style: { width: 200 } }),
    ],
    Divider: [
        scenario('Named section', 'A line with a heading.', { hasText: true, placement: 'start', label: 'Billing', style: full }),
    ],
    IconButton: [
        scenario('Row actions', 'An icon alone, where a label would crowd.', { variant: 'text', color: 'default', icon: el('SettingIcon') }),
        scenario('Floating', 'Stands over the page.', { type: 'float', shape: 'circle', variant: 'solid', color: 'primary', icon: el('SearchIcon') }),
    ],
    Checkbox: [
        scenario('Agreement', 'Said before going on.', { hasLabel: true, label: 'I accept the terms of service' }),
        scenario('Partly picked', 'Some of the items under it are on.', { indeterminate: true, hasLabel: true, label: 'All notifications' }),
    ],
    Switch: [
        scenario('Setting', 'Takes effect at once.', { checked: true }),
        scenario('Saving', 'While the change is stored.', { checked: true, loading: true }),
    ],
    Radio: [
        scenario('One answer', 'Picked, and only one of its set.', { checked: true, hasLabel: true, label: 'Pay monthly' }),
    ],
    CheckableTag: [
        scenario('Topic filter', 'Pressed on and off.', { checked: true, label: 'Design' }),
    ],
    AvatarGroup: [
        scenario('Team', 'Who is on it, the rest counted.', { maxCount: 3, children: ['A', 'G', 'L', 'M', 'T'].map(avatar) }),
    ],
    Text: [
        scenario('Hint', 'Quieter than the text around it.', { type: 'secondary', label: 'Last saved two minutes ago' }),
        scenario('Copyable', 'A value to take away.', { code: true, copyable: true, label: 'npm install midas' }),
    ],
    Title: [
        scenario('Page heading', 'The name of the page.', { level: 'h2', label: 'Project settings' }),
    ],
    Paragraph: [
        scenario('Long text', 'Cut to two lines until asked.', { ellipsis: true, rows: 2, expandable: true, expandText: 'More', label: 'Midas keeps one source of truth for design and code: what is drawn on the canvas is what runs in Play and what is exported. Variables carry every value, so a theme changes all of it at once.', style: { width: 320 } }),
    ],
    Link: [
        scenario('New tab', 'Leaves the page open behind.', { label: 'Read the documentation', href: 'https://example.com', target: '_blank' }),
    ],
    Notification: [
        scenario('With detail', 'What happened, and what to do.', { type: 'success', label: 'Export finished', description: 'Your file is ready to download.', closable: true }),
    ],
    Message: [
        scenario('Done', 'One line that goes away.', { type: 'success', label: 'Changes saved' }),
        scenario('Working', 'Stays until the work is done.', { type: 'loading', label: 'Uploading' }),
    ],
    CardMeta: [
        scenario('Person', 'Avatar, name and role.', { hasAvatar: true, avatar: avatar('G'), title: 'Grace Hopper', description: 'Engineering lead' }),
    ],
    SearchField: [
        scenario('With a button', 'Search on Enter or by the button.', { style: { width: 320 }, children: [el('Input', { placeholder: 'Search projects', allowClear: true }), el('IconButton', { variant: 'solid', color: 'primary', icon: el('SearchIcon') })] }),
    ],
    ListItem: [
        scenario('Member', 'Who, what they do, and an action.', { title: 'Ada Lovelace', description: 'Designer', hasAvatar: true, avatar: avatar('A'), hasActions: true, actions: el('Link', { label: 'Edit' }), style: { width: 360 } }),
    ],
    Pagination: [
        scenario('With the total', 'How many there are, page by page.', { total: 120, pageSize: 10, showTotal: true, totalFormat: '{start}-{end} of {total}' }),
        scenario('Short', 'Where room is tight.', { simple: true, total: 50, pageSize: 10 }),
    ],
    Autocomplete: [
        scenario('Suggestions', 'Type and pick.', { placeholder: 'Find a city', allowClear: true, options: options(['Bandung', 'Jakarta', 'Surabaya']), style: { width: 280 } }),
    ],
    Cascader: [
        scenario('Region', 'Level by level.', { placeholder: 'Choose a region', options: [{ value: 'id', label: 'Indonesia', children: [{ value: 'jb', label: 'West Java', children: [{ value: 'bdg', label: 'Bandung' }] }] }, { value: 'sg', label: 'Singapore' }], style: { width: 280 } }),
        scenario('Several places', 'Tick whole branches or single ones.', { multiple: true, showSearch: true, placeholder: 'Choose regions', options: [{ value: 'id', label: 'Indonesia', children: [{ value: 'bdg', label: 'Bandung' }, { value: 'jkt', label: 'Jakarta' }] }, { value: 'sg', label: 'Singapore' }], style: { width: 320 } }),
    ],
    Anchor: [
        scenario('On this page', 'Jumps between sections.', { items: [{ key: 'intro', href: '#intro', title: 'Introduction' }, { key: 'usage', href: '#usage', title: 'Usage' }, { key: 'api', href: '#api', title: 'API' }] }),
        scenario('Nested', 'Sections inside a section.', { items: [{ key: 'start', href: '#start', title: 'Start' }, { key: 'api', href: '#api', title: 'API', children: [{ key: 'props', href: '#props', title: 'Props' }, { key: 'events', href: '#events', title: 'Events' }] }] }),
    ],
    Skeleton: [
        scenario('Profile', 'Where a person will be.', { type: 'text', avatar: true, title: true, rows: 3, active: true, style: { width: 320 } }),
    ],
    List: [
        scenario('Titled', 'A boxed list with its heading.', { bordered: true, header: 'Recent files', footer: '3 files', style: { width: 360 }, items: ['Brief.pdf', 'Logo.svg', 'Notes.md'].map(title => el('ListItem', { title, style: full })) }),
        scenario('Grid', 'Items side by side.', { columns: '3', style: full, items: ['Brief', 'Logo', 'Notes', 'Budget', 'Plan', 'Report'].map(title => el('ListItem', { title, style: full })) }),
    ],
    Breadcrumb: [
        scenario('Path', 'Where the page sits.', { items: [{ key: 'home', title: 'Home', href: '#' }, { key: 'projects', title: 'Projects', href: '#' }, { key: 'midas', title: 'Midas' }] }),
        scenario('With a menu', 'One step of the path offers its neighbours.', { items: [{ key: 'home', title: 'Home', href: '#' }, { key: 'projects', title: 'Projects', menu: { items: [{ key: 'midas', label: 'Midas' }, { key: 'docs', label: 'Docs' }] } }, { key: 'settings', title: 'Settings' }] }),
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
    Tooltip: [
        scenario('Name an icon', 'Says what a button does.', { label: 'Settings', trigger: 'hover', triggerContent: el('IconButton', { icon: el('SettingIcon') }) }),
    ],
    Popover: [
        scenario('More to read', 'A short note with a title.', { title: 'Storage', description: '8 of 10 GB used.', trigger: 'click', triggerContent: plain('Details') }),
    ],
    Popconfirm: [
        scenario('Delete', 'Asks once before it is gone.', { title: 'Delete this file?', description: 'This cannot be undone.', okText: 'Delete', cancelText: 'Keep', triggerContent: el('Button', { label: 'Delete', color: 'danger' }) }),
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
    Rate: [
        scenario('Review', 'Stars, halves allowed.', { value: 3.5, allowHalf: true }),
    ],
    Slider: [
        scenario('Price range', 'Two ends of a range.', { range: true, start: 20, value: 70, tooltipFormat: '${value}', style: { width: 320 } }),
        scenario('Named steps', 'Marks under the rail.', { value: 50, marks: '0:Off,50:Half,100:Full', style: { width: 320 } }),
    ],
    Calendar: [
        scenario('Pick a range', 'From one day to another.', { fullscreen: false, range: true }),
    ],
    DatePicker: [
        scenario('Booking', 'From and to.', { range: true, style: { width: 280 } }),
        scenario('Month', 'When the day does not matter.', { picker: 'month', style: { width: 280 } }),
        scenario('With time', 'A day and the hour in it.', { showTime: true, style: { width: 280 } }),
        scenario('Several days', 'Each one picked stays.', { multiple: true, style: { width: 280 } }),
    ],
    TimePicker: [
        scenario('Opening hour', 'Hours and minutes.', { format: 'HH:mm', minuteStep: 15, style: { width: 200 } }),
    ],
    Timeline: [
        scenario('Order history', 'What happened, newest last.', { items: [['Ordered', 'Monday, 09:10'], ['Packed', 'Monday, 15:40'], ['Shipped', 'Tuesday, 08:05']].map(([title, description]) => el('TimelineItem', { title, description })) }),
    ],
    TreeSelect: [
        scenario('Folder', 'Where to save it.', { placeholder: 'Choose a folder', treeData: [{ value: 'design', title: 'Design', children: [{ value: 'icons', title: 'Icons' }] }, { value: 'code', title: 'Code' }], style: { width: 280 } }),
    ],
    Upload: [
        scenario('Drop area', 'Drag files in or click.', { type: 'drag', dragText: 'Drop your files here', hint: 'PNG or PDF, up to 10 MB', multiple: true, style: { width: 360 } }),
        scenario('Already uploaded', 'Files the record came with, and one that failed.', { defaultFileList: [{ uid: '1', name: 'brief.pdf', status: 'done' }, { uid: '2', name: 'logo.svg', status: 'error' }], trigger: el('Button', { label: 'Add file' }), style: { width: 360 } }),
    ],
    InputOTP: [
        scenario('Verification code', 'Six digits from the message.', { length: 6 }),
        scenario('Hidden', 'A PIN nobody reads over the shoulder.', { length: 4, mask: true, value: '1234' }),
    ],
    CheckboxGroup: [
        scenario('Channels', 'Any number of them.', { direction: 'vertical', options: options(['Email', 'SMS', 'Push']), value: ['email', 'push'] }),
    ],
    CellValue: [
        scenario('Plain', 'A value in a table cell.', { kind: 'text', value: 'Bandung' }),
    ],
    Chart: [
        scenario('Sales by month', 'Two series side by side.', { type: 'column', title: 'Sales', categories: 'Jan,Feb,Mar,Apr', data: 'Online: 30,42,38,55|Store: 24,28,31,36', style: full }),
        scenario('Share', 'Parts of a whole.', { type: 'donut', title: 'Traffic', categories: 'Search,Direct,Social', data: 'Search: 55|Direct: 30|Social: 15', style: { width: 360 } }),
    ],
    Leaderboard: [
        scenario('Top sellers', 'Ranked by score.', { showRank: true, highlightTop: 3, style: { width: 360 }, children: [['Grace', 'Jakarta', '98'], ['Ada', 'Bandung', '91'], ['Alan', 'Surabaya', '87']].map(([name, detail, value], i) => el('LeaderboardEntry', { name, detail, value, rank: String(i + 1), showRank: true, highlighted: i < 3 })) }),
    ],
    GoalCard: [
        scenario('Quarter target', 'How far along.', { title: 'New customers', current: '320', target: '400', deadline: 'Ends 31 March', percent: '80%', withStatus: true, status: el('Tag', { label: 'On track', color: 'success' }), progress: el('Progress', { percent: 80, showInfo: false, style: { width: 240 } }), style: { width: 320 } }),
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
