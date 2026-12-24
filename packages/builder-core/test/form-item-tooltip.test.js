// FormItem's label tooltip (antd `tooltip`): a help icon after the label that says the text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';

test('the export draws the icon after the label with the text as its title', () => {
    const model = modelFor(TEMPLATES.get('formitem'));
    const code = generateComponent(model.template, model.binding, model.variables, 'FormItem', model.frame, id => model.created.filter(n => n.parentId === id)).files['FormItem.tsx'];
    assert.match(code, /tooltip\?: string;/);
    assert.match(code, /\{hasTooltip && <span className="formitem-tooltipIcon" title=\{tooltip\}>\{tooltipIcon \?\? <svg[^}]*\}<\/span>\}/);
});
