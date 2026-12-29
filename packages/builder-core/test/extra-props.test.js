import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const exportOf = id => {
    const t = TEMPLATES.get(id), m = modelFor(t), name = componentNameOf(t);
    const out = generateComponent(m.template, m.binding, m.variables, name, m.frame, x => m.created.filter(n => n.parentId === x), { composed: o => modelFor(TEMPLATES.get(o)).binding });
    return { tsx: out.files[`${name}.tsx`], css: out.files[`${name}.css`] };
};

const CASES = {
    'antd-avatar': [/gap = 4, srcSet, crossOrigin, draggable/, /className="antd-avatar-img"/, /scale\(/],
    'antd-card': [/className="antd-card-tabList" role="tablist"/, /export function CardGrid/, /onTabChange\?\.\(o\.key\)/],
    'antd-progress': [/antd-progress-innerText/, /100 - 2 \* strokeWidth/, /data-percent-inner/],
    input: [/count\?\.exceedFormatter/, /data-exceed=/],
    inputnumber: [/stringMode \? next : Number\(next\)/, /upIcon \?\? <svg/, /downIcon \?\? <svg/],
    'antd-drawer': [/antd-drawer-resizer/, /--antd-drawer-push/, /data-no-push/],
    'antd-anchor': [/children\?: AnchorEntry\[\]/, /paddingInlineStart: o\.level \* 16/],
};

for (const [id, patterns] of Object.entries(CASES)) {
    test(`${id} exports its extra antd props`, () => {
        const { tsx, css } = exportOf(id);
        for (const pattern of patterns) assert.match(tsx, pattern);
        assert.ok(css.length > 0);
    });
}

const MORE = {
    'antd-paragraph': [/title=\{ellipsis && !expanded && tooltip/, /className="antd-paragraph-suffix"/, /symbol\(expanded\)/, /collapsible === false/],
    'antd-tree': [/blockNode=\{blockNode\}/, /draggable=\{draggable && !node\.disabled/, /export const DirectoryTree/],
    'antd-upload': [/itemRender \? <Fragment/, /strokeWidth=\{progress\?\.strokeWidth\}/],
    'antd-layout': [/zeroWidthTriggerStyle : undefined/, /data-zero-width/],
    'antd-cascader': [/export function CascaderPanel/, /<CascaderOption expandIcon=\{expandIcon\}/],
    'antd-cascader-option': [/\{expandIcon \?\? <svg/],
    'antd-autocomplete': [/<Field \{\.\.\./, /heading=\{o\.heading\}/],
    'checkbox': [/<input className="checkbox-input" type="checkbox" name=\{name\} required=\{required\}/],
    'radio': [/<input className="radio-input" type="radio"/],
    'antd-tabs': [/onEdit\?: \(targetKey: string \| undefined, action: 'add' \| 'remove'\) => void;/, /className="antd-tabs-add"/],
    'antd-menu': [/depth === 1 && inlineCollapsed/, /openKeys\?: string\[\];/, /onOpenChange=\{\(v: boolean\) => toggleOpen\(o\.key, v\)\}/],
    'antd-submenu': [/const open = openProp \?\? openLocal;/, /if \(!open \|\| inline\) return;/],
    'antd-pagination': [/onShowSizeChange\?: \(current: number, pageSize: number\) => void;/, /sizeChangerProp \?\? <Select/],
    'antd-table': [/expandedRowRender/, /onFilterConfirm=\{\(\) => filterBy\(key, draft\[key\] \?\? \[\]\)\}/],
    'antd-table-row': [/onExpand\?\.\(!open\)/],
    'antd-form': [/export \{ useForm, FormList \} from '\.\/formContext';/, /scrollToFirstError/, /onReset\?\.\(\)/],
    'formitem': [/data-unmarked/],
};

for (const [id, patterns] of Object.entries(MORE)) {
    test(`${id} exports its extra antd props (second batch)`, () => {
        const { tsx } = exportOf(id);
        for (const pattern of patterns) assert.match(tsx, pattern);
    });
}

const DATES = {
    'antd-calendar': [/cellRender\?: \(date: string/, /headerRender\?\.\(/, /isoWeekOf\(cells/, /values\.includes\(c\.value\)/],
    'antd-day-cell': [/className="antd-day-cell-extra"/],
    'antd-date-picker': [/picker\?: 'date' \| 'week' \| 'month' \| 'quarter' \| 'year';/, /QuarterPanel/, /weekText\(v\)/, /needConfirm \|\| showTime/, /data-placement=\{placement\}/, /formatStamp\(weekDays\(one\)[0] \?\? one, format\)/],
    'antd-time-panel': [/disabled=\{\(disabledTime\?\.disabledHours/],
    'antd-time-picker': [/showNow && <button/, /export function TimePickerRangePicker/, /disabledTime=\{disabledTime\}/, /format\.includes\('ss'\)/],
};

for (const [id, patterns] of Object.entries(DATES)) {
    test(`${id} exports its date and time props`, () => {
        const { tsx } = exportOf(id);
        for (const pattern of patterns) assert.match(tsx, pattern);
    });
}
