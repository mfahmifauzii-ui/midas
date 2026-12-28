// Dialog footer (antd Modal): Cancel and OK are real Buttons the dialog's okText, cancelText, okType and confirmLoading write; a press on either takes the dialog out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { composedWrites } from '../src/behavior-engine/compose.js';
import { closeOnPress } from '../src/prototype/popup.js';
import { modelFor } from './helpers/box-template.js';

const dialog = TEMPLATES.get('antd-dialog');
const buttonBinding = variables => {
    const out = { variables: {} };
    for (const prop of ['variant', 'color', 'size']) {
        const def = TEMPLATES.get('button').props[prop];
        const id = `button-${prop}`;
        variables.collections.push({ id, name: `Button ${prop}`, modes: def.modes.map(name => ({ id: `${id}-${name}`, name })) });
        out.variables[prop] = id;
    }
    return out;
};

test('the footer holds a Cancel and an OK Button that the dialog props write (antd okText, cancelText, okType, confirmLoading)', () => {
    assert.deepEqual(validateTemplateSchema(dialog, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const [cancel, ok] = dialog.slots;
    assert.deepEqual(composedWrites(ok, { okText: 'Save', confirmLoading: true, okType: 'default' }), { props: { label: 'Save', loading: true }, modes: { variant: 'outlined', color: 'default' } });
    assert.deepEqual(composedWrites(cancel, { cancelText: 'Back' }).props, { label: 'Back' });
});

test('the export draws them with the Button: OK spins while confirmLoading or onConfirm is pending, and either takes the dialog out', () => {
    const model = modelFor(dialog);
    const button = buttonBinding(model.variables);
    const out = generateComponent(dialog, model.binding, model.variables, 'Dialog', model.frame, id => model.created.filter(n => n.parentId === id), { composed: () => button });
    assert.deepEqual(out.problems, []);
    const tsx = out.files['Dialog.tsx'];
    assert.match(tsx, /loading=\{confirmLoading \|\| confirming\}/);
    assert.match(tsx, /const cancel = \(\) => \{ onCancel\?\.\(\); setDismissed\(true\); onClose\?\.\(\); \};/);
    assert.match(tsx, /try \{ await \(onOk \?\? onConfirm\)\?\.\(\); setDismissed\(true\); onClose\?\.\(\); \}/);
});

test('in Play a press on a composed Button outside any popup dismisses the root that holds it', () => {
    const attrs = new Map();
    const root = { hasAttribute: n => attrs.has(n), setAttribute: (n, v) => attrs.set(n, v), style: {}, ownerDocument: null, closest: sel => (sel === '[data-press-root]' ? root : null) };
    const slot = { parentElement: root, closest: sel => (sel === '[data-popup-close]' ? slot : null) };
    const target = { closest: sel => (sel === '[data-popup]' ? null : sel === '[data-popup-close]' ? slot : null) };
    closeOnPress(target);
    assert.ok(attrs.has('data-dismissed'));
});
