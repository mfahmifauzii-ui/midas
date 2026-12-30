import { validateTemplateSchema } from './validate-schema.js';
import { BUTTON } from '../templates/button.js';
import { INPUT } from '../templates/input.js';
import { FORM_ITEM } from '../templates/form-item.js';
import { CHECKBOX_GROUP } from '../templates/checkbox-group.js';
import { FORM } from '../templates/form.js';
import { LIST } from '../templates/list.js';
import { ICON_BUTTON } from '../templates/icon-button.js';
import { CHECKBOX } from '../templates/checkbox.js';
import { SWITCH } from '../templates/switch.js';
import { RADIO } from '../templates/radio.js';
import { INPUTNUMBER } from '../templates/inputnumber.js';
import { BADGE } from '../templates/badge.js';
import { TAG } from '../templates/tag.js';
import { CARD_META } from '../templates/card-meta.js';
import { COLOR_PICKER } from '../templates/color-picker.js';
import { CHECKABLE_TAG } from '../templates/checkable-tag.js';
import { DIVIDER } from '../templates/divider.js';
import { AVATAR } from '../templates/avatar.js';
import { AVATAR_GROUP } from '../templates/avatar-group.js';
import { TEXT } from '../templates/text.js';
import { TITLE } from '../templates/title.js';
import { PARAGRAPH } from '../templates/paragraph.js';
import { LINK } from '../templates/link.js';
import { ALERT } from '../templates/alert.js';
import { NOTIFICATION } from '../templates/notification.js';
import { MESSAGE } from '../templates/message.js';
import { CARD } from '../templates/card.js';
import { DIALOG } from '../templates/dialog.js';
import { SPIN } from '../templates/spin.js';
import { EMPTY } from '../templates/empty.js';
import { RESULT } from '../templates/result.js';
import { SKELETON } from '../templates/skeleton.js';
import { SEARCH } from '../templates/search.js';
import { STATISTIC } from '../templates/statistic.js';
import { LIST_ITEM } from '../templates/list-item.js';
import { MENU_ITEM } from '../templates/menu-item.js';
import { SUBMENU } from '../templates/submenu.js';
import { MENU_GROUP } from '../templates/menu-group.js';
import { MENU } from '../templates/menu.js';
import { PAGE_HEADER } from '../templates/page-header.js';
import { CONTENT } from '../templates/content.js';
import { FOOTER } from '../templates/footer.js';
import { LAYOUT } from '../templates/layout.js';
import { DROPDOWN_MENU } from '../templates/dropdown-menu.js';
import { TOOLTIP } from '../templates/tooltip.js';
import { POPOVER } from '../templates/popover.js';
import { POPCONFIRM } from '../templates/popconfirm.js';
import { DRAWER } from '../templates/drawer.js';
import { SEGMENT } from '../templates/segment.js';
import { SEGMENTED } from '../templates/segmented.js';
import { COLLAPSE_PANEL } from '../templates/collapse-panel.js';
import { COLLAPSE } from '../templates/collapse.js';
import { STEP } from '../templates/step.js';
import { STEPS } from '../templates/steps.js';
import { PROGRESS } from '../templates/progress.js';
import { TIMELINE_ITEM } from '../templates/timeline-item.js';
import { TIMELINE } from '../templates/timeline.js';
import { DESCRIPTIONS_ITEM } from '../templates/descriptions-item.js';
import { DESCRIPTIONS } from '../templates/descriptions.js';
import { TREE_NODE } from '../templates/tree-node.js';
import { TREE } from '../templates/tree.js';
import { RATE_STAR } from '../templates/rate-star.js';
import { CODE_CELL } from '../templates/code-cell.js';
import { INPUT_OTP } from '../templates/input-otp.js';
import { FILTER_BAR } from '../templates/filter-bar.js';
import { CHART } from '../templates/chart.js';
import { LEADERBOARD_ENTRY } from '../templates/leaderboard-entry.js';
import { LEADERBOARD } from '../templates/leaderboard.js';
import { GOAL_CARD } from '../templates/goal-card.js';
import { RATE } from '../templates/rate.js';
import { SLIDER } from '../templates/slider.js';
import { DAY_CELL } from '../templates/day-cell.js';
import { CALENDAR_ROW } from '../templates/calendar-row.js';
import { CALENDAR } from '../templates/calendar.js';
import { TIME_OPTION } from '../templates/time-option.js';
import { TIME_PANEL } from '../templates/time-panel.js';
import { DATE_PICKER } from '../templates/date-picker.js';
import { PICKER_PRESET, PICKER_PRESETS } from '../templates/picker-preset.js';
import { TIME_PICKER } from '../templates/time-picker.js';
import { RADIO_GROUP } from '../templates/radio-group.js';
import { COL } from '../templates/col.js';
import { ROW } from '../templates/row.js';
import { FLEX } from '../templates/flex.js';
import { SPACE } from '../templates/space.js';
import { SPACE_ADDON } from '../templates/space-addon.js';
import { SPACE_COMPACT } from '../templates/space-compact.js';
import { PAGINATION } from '../templates/pagination.js';
import { PAGINATION_ITEM } from '../templates/pagination-item.js';
import { SELECT } from '../templates/select.js';
import { AUTOCOMPLETE } from '../templates/autocomplete.js';
import { CASCADER } from '../templates/cascader.js';
import { TREE_SELECT } from '../templates/tree-select.js';
import { IMAGE } from '../templates/image.js';
import { IMAGE_GROUP } from '../templates/image-group.js';
import { ANCHOR_LINK } from '../templates/anchor-link.js';
import { ANCHOR } from '../templates/anchor.js';
import { CASCADER_OPTION } from '../templates/cascader-option.js';
import { SELECT_OPTION } from '../templates/select-option.js';
import { BREADCRUMB } from '../templates/breadcrumb.js';
import { BREADCRUMB_ITEM } from '../templates/breadcrumb-item.js';
import { TAB } from '../templates/tab.js';
import { TABS } from '../templates/tabs.js';
import { TAB_PANE } from '../templates/tab-pane.js';
import { TABLE_TOOLBAR } from '../templates/table-toolbar.js';
import { TABLE_CELL } from '../templates/table-cell.js';
import { TABLE_ROW } from '../templates/table-row.js';
import { TABLE } from '../templates/table.js';
import { SECTION_HEADER } from '../templates/section-header.js';
import { PROFILE } from '../templates/profile.js';
import { UPLOAD_ITEM } from '../templates/upload-item.js';
import { UPLOAD } from '../templates/upload.js';
import { CELL_VALUE } from '../templates/cell-value.js';

/**
 * Validate every template and index it by id. An invalid schema throws: the registry never holds a broken template. A slot's `accepts` may
 * name any template of the registry, whatever the order, itself included. A registry is built the same way from the templates of a document.
 * @param {import('../templates/schema.js').TemplateSchema[]} schemas
 * @returns {Map<string, import('../templates/schema.js').TemplateSchema>}
 */
export function createTemplateRegistry(schemas) {
    const byId = new Map();
    const templateIds = new Set(schemas.map(s => s?.id));
    const schemaById = new Map(schemas.map(s => [s?.id, s]));
    for (const schema of schemas) {
        const problems = validateTemplateSchema(schema, { templateIds, schemas: schemaById });
        if (problems.length) throw new Error(`Invalid template "${schema?.id ?? '?'}": ${problems.join('; ')}`);
        if (byId.has(schema.id)) throw new Error(`Duplicate template id "${schema.id}"`);
        byId.set(schema.id, schema);
    }
    return byId;
}

/** The templates the engine ships. */
export const BUILT_IN_TEMPLATES = createTemplateRegistry([BUTTON, INPUT, FORM_ITEM, LIST, ICON_BUTTON, CHECKBOX, SWITCH, RADIO, INPUTNUMBER, BADGE, TAG, CHECKABLE_TAG, DIVIDER, AVATAR, AVATAR_GROUP, IMAGE, IMAGE_GROUP, TEXT, TITLE, PARAGRAPH, LINK, ALERT, NOTIFICATION, MESSAGE, CARD_META, CARD, DIALOG, SPIN, EMPTY, SEARCH, STATISTIC, LIST_ITEM, RADIO_GROUP, PAGINATION_ITEM, PAGINATION, SELECT_OPTION, SELECT, AUTOCOMPLETE, CASCADER_OPTION, CASCADER, ANCHOR_LINK, ANCHOR, BREADCRUMB_ITEM, BREADCRUMB, TAB, TAB_PANE, TABS, TABLE_TOOLBAR, SKELETON, TABLE_CELL, TABLE_ROW, TABLE, MENU_ITEM, SUBMENU, MENU_GROUP, MENU, PROFILE, PAGE_HEADER, CONTENT, FOOTER, LAYOUT, DROPDOWN_MENU, TOOLTIP, POPOVER, POPCONFIRM, DRAWER, SEGMENT, SEGMENTED, COLLAPSE_PANEL, COLLAPSE, STEP, STEPS, RATE_STAR, RATE, SLIDER, DAY_CELL, CALENDAR_ROW, CALENDAR, TIME_OPTION, TIME_PANEL, PICKER_PRESET, PICKER_PRESETS, DATE_PICKER, TIME_PICKER, PROGRESS, TIMELINE_ITEM, TIMELINE, TREE_NODE, TREE, TREE_SELECT, SECTION_HEADER, UPLOAD_ITEM, UPLOAD, CELL_VALUE, CODE_CELL, INPUT_OTP, FILTER_BAR, CHART, LEADERBOARD_ENTRY, LEADERBOARD, GOAL_CARD, SPACE, SPACE_ADDON, SPACE_COMPACT, FLEX, COL, ROW, DESCRIPTIONS_ITEM, DESCRIPTIONS, CHECKBOX_GROUP, RESULT, FORM, COLOR_PICKER]);

/**
 * The registry every engine call reads: the built-in templates and the Custom templates of the open document (see custom-templates.js, which fills it).
 * One Map, so a call site never asks which of the two a template is.
 */
export const TEMPLATES = new Map(BUILT_IN_TEMPLATES);

/**
 * Whether two mode lists name the same modes: same count, matched case-insensitively, in any order.
 * Entries may be mode names or `{ name }` mode objects.
 * @param {(string | { name: string })[]} a
 * @param {(string | { name: string })[]} b
 */
export function sameModes(a, b) {
    const keys = list => list.map(m => String(typeof m === 'string' ? m : m?.name ?? '').trim().toLowerCase());
    const ka = keys(a), kb = keys(b);
    return ka.length === kb.length && kb.every(k => ka.includes(k));
}

/**
 * The collection name for a template dimension: always "<Template> <Name>", regardless of creation order:
 * "<Template> <Name>" (e.g. "Input Variant"). Schema data (the template name and the declared collection),
 * never a guess.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {import('../templates/schema.js').VariableProp} def
 */
export function fallbackCollection(template, def) {
    return `${template.name} ${def.collection}`;
}

/**
 * [propName, def] for every variable prop of a template (the dimensions a binding may name).
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {[string, import('../templates/schema.js').VariableProp][]}
 */
export function variableProps(template) {
    /** @type {[string, import('../templates/schema.js').VariableProp][]} */
    const out = [];
    for (const [name, def] of Object.entries(template.props)) if (def.source === 'variable') out.push([name, def]);
    return out;
}

