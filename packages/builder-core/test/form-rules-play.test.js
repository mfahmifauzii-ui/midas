// A FormItem's rules are data on the instance; Play runs the same check as the export.
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { valueProblem } from '../src/behavior-engine/instance-props.js';
import { FORM_RULES_FILE, generateComponent } from '../src/behavior-engine/codegen.js';
import { componentNameOf } from '../src/index.js';
import { brokenRule } from '../src/prototype/form-rules.js';
import { playRootOf } from './helpers/play-root.js';
import { modelFor } from './helpers/box-template.js';

const formitem = TEMPLATES.get('formitem');

test('FormItem holds rules and a validate trigger', () => {
    assert.deepEqual(validateTemplateSchema(formitem, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(formitem.props.rules, { source: 'literal', type: 'rules', default: [] });
    assert.deepEqual(formitem.props.validateTrigger.options, ['change', 'blur']);
});

test('a rule is one check and a message', () => {
    const def = formitem.props.rules;
    assert.equal(valueProblem(def, [{ required: true, message: 'Needed' }, { min: 2, message: 'Short', warningOnly: true }, { pattern: '^a', message: 'a' }]), null);
    assert.match(valueProblem(def, [{ required: true }]), /message/);
    assert.match(valueProblem(def, [{ message: 'x' }]), /one check/);
    assert.match(valueProblem(def, [{ min: 1, max: 2, message: 'x' }]), /one check/);
    assert.match(valueProblem(def, [{ pattern: '(', message: 'x' }]), /expression/);
    assert.match(valueProblem(def, 'required'), /list/);
});

test('Play checks a value as the export does', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'rules-')), 'formRules.ts');
    writeFileSync(file, FORM_RULES_FILE);
    const exported = (await import(pathToFileURL(file).href)).brokenRule;
    const rules = [[{ required: true, message: 'r' }], [{ min: 3, message: 'n' }], [{ max: 3, message: 'x', warningOnly: true }], [{ pattern: '^a+$', message: 'p' }], [{ required: true, message: 'r' }, { min: 2, message: 'n' }]];
    for (const value of [undefined, null, '', false, true, 0, 5, 'a', 'aaaa', 'b', [], ['a'], ['a', 'b', 'c', 'd']]) {
        for (const set of rules) assert.deepEqual(brokenRule(set, value), exported(set, value), `${JSON.stringify(value)} ${JSON.stringify(set)}`);
    }
});

test('Play marks a FormItem with rules, and the export does not list them as props twice', () => {
    const root = playRootOf(formitem, { rules: [{ required: true, message: 'Needed' }], validateTrigger: 'blur', hasFeedback: true }).root;
    assert.deepEqual(JSON.parse(root.attrs['data-form-rules']), [{ required: true, message: 'Needed' }]);
    assert.equal(root.attrs['data-validate-trigger'], 'blur');
    assert.equal(root.attrs['data-has-feedback'], true);
    assert.equal('data-form-rules' in playRootOf(formitem, {}).root.attrs, false);
    const model = modelFor(formitem);
    const tsx = generateComponent(formitem, model.binding, model.variables, componentNameOf(formitem), model.frame, id => model.created.filter(n => n.parentId === id)).files['FormItem.tsx'];
    assert.equal(tsx.match(/^  rules\?:/gm).length, 1);
    assert.equal(tsx.match(/^  validateTrigger\?:/gm).length, 1);
});

test('a component with a Status says which mode is which, and a submit Button says so', () => {
    assert.deepEqual(Object.keys(JSON.parse(playRootOf(TEMPLATES.get('antd-code-cell'), {}).root.attrs['data-status-modes'])), ['default', 'error', 'warning']);
    const input = playRootOf(TEMPLATES.get('input'), {}).root;
    assert.deepEqual(Object.keys(JSON.parse(input.attrs['data-status-modes'])), ['default', 'error', 'warning']);
    assert.equal(playRootOf(TEMPLATES.get('button'), { htmlType: 'submit' }).root.attrs['data-submit'], true);
    assert.equal('data-submit' in playRootOf(TEMPLATES.get('button'), {}).root.attrs, false);
});

test('the panel adds, changes and removes rules', async () => {
    const { editRules } = await import('../src/prototype/form-rules.js');
    let rules = editRules([], { add: true });
    assert.deepEqual(rules, [{ required: true, message: 'This field is required' }]);
    rules = editRules(rules, { index: 0, field: 'check', value: 'min' });
    rules = editRules(rules, { index: 0, field: 'value', value: '3' });
    rules = editRules(rules, { index: 0, field: 'message', value: 'Too short' });
    rules = editRules(rules, { index: 0, field: 'warningOnly', value: true });
    assert.deepEqual(rules, [{ min: 3, message: 'Too short', warningOnly: true }]);
    assert.deepEqual(editRules(rules, { index: 0, field: 'warningOnly', value: false }), [{ min: 3, message: 'Too short' }]);
    assert.deepEqual(editRules(rules, { remove: 0 }), []);
});

test('a file may hold a list of rules on an instance, and nothing else that is a list', async () => {
    const { assertBehaviorShape } = await import('../src/behavior-engine/data.js');
    const file = props => ({ pages: [{ name: 'P', nodes: [{ id: 'i', name: 'Item', isInstance: true, behavior: { version: 2, props } }] }] });
    assert.doesNotThrow(() => assertBehaviorShape(file({ rules: [{ required: true, message: 'Needed' }] })));
    assert.throws(() => assertBehaviorShape(file({ rules: [{ required: true }] })), /list of rules/);
    assert.throws(() => assertBehaviorShape(file({ label: ['a'] })), /list of rules/);
});
