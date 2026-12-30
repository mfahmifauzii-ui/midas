// Which page of the Design System holds which template's section: related components share one. The pages are children of the Design System page, in this order.
import { ICONS_SECTION } from './design-system.js';

export const DESIGN_SYSTEM_PAGES = [
    ['Button', ['button', 'icon-button']],
    ['Typography', ['antd-title', 'antd-text', 'antd-paragraph', 'antd-link']],
    ['Layout', ['antd-layout', 'antd-page-header', 'antd-section-header', 'antd-content', 'antd-footer']],
    ['Grid & Space', ['antd-row', 'antd-col', 'antd-flex', 'antd-space', 'antd-space-compact', 'antd-space-addon', 'antd-divider']],
    ['Menu', ['antd-menu', 'antd-menu-item', 'antd-submenu', 'antd-menu-group', 'antd-dropdown-menu']],
    ['Breadcrumb', ['antd-breadcrumb', 'antd-breadcrumb-item']],
    ['Tabs', ['antd-tabs', 'antd-tab', 'antd-tab-pane']],
    ['Pagination', ['antd-pagination', 'antd-pagination-item']],
    ['Steps', ['antd-steps', 'antd-step']],
    ['Anchor', ['antd-anchor', 'antd-anchor-link']],
    ['Input', ['input', 'inputnumber', 'antd-search', 'antd-input-otp', 'antd-code-cell']],
    ['Select & Cascader', ['antd-select', 'antd-select-option', 'antd-autocomplete', 'antd-cascader', 'antd-cascader-option']],
    ['Checkbox & Radio', ['checkbox', 'antd-checkbox-group', 'radio', 'antd-radio-group']],
    ['Switch & Segmented', ['switch', 'antd-segmented', 'antd-segment']],
    ['Color Picker', ['antd-color-picker']],
    ['Slider & Rate', ['antd-slider', 'antd-rate', 'antd-rate-star']],
    ['Date & Time', ['antd-date-picker', 'antd-time-picker', 'antd-calendar', 'antd-calendar-row', 'antd-day-cell', 'antd-time-panel', 'antd-time-option', 'antd-picker-presets', 'antd-picker-preset']],
    ['Upload', ['antd-upload', 'antd-upload-item']],
    ['Form', ['antd-form', 'formitem']],
    ['Tag & Badge', ['antd-tag', 'antd-checkable-tag', 'antd-badge']],
    ['Avatar', ['antd-avatar', 'antd-avatar-group', 'antd-profile']],
    ['Image', ['antd-image', 'antd-image-group']],
    ['Card', ['antd-card', 'antd-card-meta']],
    ['List', ['list', 'antd-list-item']],
    ['Table', ['antd-table', 'antd-table-row', 'antd-table-cell', 'antd-cell-value', 'table-toolbar', 'antd-filter-bar']],
    ['Tree', ['antd-tree', 'antd-tree-node', 'antd-tree-select']],
    ['Descriptions', ['antd-descriptions', 'antd-descriptions-item']],
    ['Collapse', ['antd-collapse', 'antd-collapse-panel']],
    ['Timeline', ['antd-timeline', 'antd-timeline-item']],
    ['Statistic & Chart', ['antd-statistic', 'antd-chart', 'antd-goal-card', 'antd-leaderboard', 'antd-leaderboard-entry']],
    ['Tooltip & Popover', ['antd-tooltip', 'antd-popover', 'antd-popconfirm']],
    ['Dialog & Drawer', ['antd-dialog', 'antd-drawer']],
    ['Alert & Notification', ['antd-alert', 'antd-message', 'antd-notification']],
    ['Status', ['antd-spin', 'antd-skeleton', 'antd-progress', 'antd-empty', 'antd-result']],
];

/**
 * The page a section of the Design System goes on: the Icons page, its template's group, or a page of its own name for a template no group lists (a Custom one).
 * Null for a frame that is no section of these templates.
 * @param {{ id: string, name: string }[]} templates
 * @param {string} section the section frame's name
 */
export function designSystemPageName(templates, section) {
    if (section === ICONS_SECTION.name) return ICONS_SECTION.name;
    const template = templates.find(t => t.name === section);
    if (!template) return null;
    return DESIGN_SYSTEM_PAGES.find(([, ids]) => ids.includes(template.id))?.[0] ?? template.name;
}

/** Where a page stands among the Design System's pages: the Icons page first, a Custom template's page last. */
export function designSystemPageRank(name) {
    if (name === ICONS_SECTION.name) return -1;
    const i = DESIGN_SYSTEM_PAGES.findIndex(([n]) => n === name);
    return i < 0 ? DESIGN_SYSTEM_PAGES.length : i;
}
