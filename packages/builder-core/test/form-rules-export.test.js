// FormItem runs its rules in the export; controls that hold their value in state report it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { componentNameOf } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

const files = id => {
    const model = modelFor(TEMPLATES.get(id));
    return generateComponent(model.template, model.binding, model.variables, componentNameOf(model.template), model.frame, x => model.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding }).files;
};

test('FormItem takes rules and a validate trigger, and shows what they find', () => {
    const out = files('formitem'), code = out['FormItem.tsx'];
    assert.match(code, /rules\?: FormRuleOf\[\];/);
    assert.match(code, /validateTrigger\?: \('change' \| 'blur'\)\[\];/);
    assert.match(code, /help: helpGiven = ""/);
    assert.match(code, /const help = helpGiven !== "" \? helpGiven : checked\?\.message \?\? "";/);
    assert.match(code, /<FormValueContext\.Provider value=\{report\}>/);
    assert.match(code, /addEventListener\("submit"/);
    assert.match(out['formRules.ts'], /export function brokenRule/);
});

for (const id of ['antd-select', 'antd-checkbox-group', 'antd-input-otp', 'checkbox', 'switch', 'radio']) {
    test(`${id} reports its value to its FormItem`, () => {
        const code = files(id)[`${componentNameOf(TEMPLATES.get(id))}.tsx`];
        assert.match(code, /const report = useContext\(FormValueContext\);/);
        assert.match(code, /report\?\.\(/);
    });
}
