import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('antd Cascader displayRender: the host writes the trigger text of the chosen path', () => {
    const tpl = TEMPLATES.get('antd-cascader'), m = modelFor(tpl), option = modelFor(TEMPLATES.get('antd-cascader-option'));
    const variables = { collections: [...m.variables.collections, ...option.variables.collections], items: [...m.variables.items, ...option.variables.items] };
    const out = generateComponent(tpl, m.binding, variables, 'Cascader', m.frame, x => m.created.filter(n => n.parentId === x), {
        composed: id => (id === 'antd-cascader-option' ? option.binding : undefined),
    });
    const tsx = out.files['Cascader.tsx'];
    assert.match(tsx, /displayRender\?: \(labels: string\[\]\) => ReactNode;/);
    assert.match(tsx, /displayRender && !many \? displayRender\(C\.labelsOf\(/);
});
