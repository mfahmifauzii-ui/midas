// antd's popupRender and renderExtraFooter: what the host draws around or under a popup, in the export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const exportOf = id => {
    const t = TEMPLATES.get(id), m = modelFor(t);
    const out = generateComponent(m.template, m.binding, m.variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: o => modelFor(TEMPLATES.get(o)).binding });
    assert.deepEqual(out.problems, [], id);
    return out.files[`${componentNameOf(t)}.tsx`];
};

test('Select, TreeSelect and Cascader take popupRender around their options', () => {
    for (const id of ['antd-select', 'antd-tree-select', 'antd-cascader']) {
        const tsx = exportOf(id);
        assert.match(tsx, /popupRender\?: \(menu: ReactNode\) => ReactNode;/, id);
        assert.match(tsx, new RegExp(`className="${id}-optionsBox"[^\\n]*>\\n +\\{\\(popupRender \\?\\? \\(\\(menu: ReactNode\\) => menu\\)\\)\\(<>`), id);
    }
});

test('Date Picker and Time Picker take renderExtraFooter under their panel', () => {
    for (const id of ['antd-date-picker', 'antd-time-picker']) {
        const tsx = exportOf(id);
        assert.match(tsx, /renderExtraFooter\?: \(\) => ReactNode;/, id);
        assert.match(tsx, new RegExp(`\\{renderExtraFooter && <div className="${id}-extraFooter">\\{renderExtraFooter\\(\\)\\}</div>\\}\\n +</div>`), id);
    }
});
