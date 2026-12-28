import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const tsx = id => {
    const m = modelFor(TEMPLATES.get(id));
    return generateComponent(m.template, m.binding, m.variables, 'C', m.frame, p => m.created.filter(n => n.parentId === p)).files['C.tsx'];
};

test('the exported Input reports Enter and its clear icon (antd onPressEnter, onClear)', () => {
    const code = tsx('input');
    assert.match(code, /onPressEnter\?: KeyboardEventHandler<HTMLInputElement \| HTMLTextAreaElement>;/);
    assert.match(code, /onClear\?: \(\) => void;/);
    assert.match(code, /onKeyDown=\{\(e\) => \{ if \(e\.key === "Enter"\) onPressEnter\?\.\(e as never\); \}\}/);
    assert.match(code, /className="input-clear" onClick=\{\(\) => \{ setInnerValue\(""\); onChange\?\.\(\{ target: \{ value: "" \} \} as ReactChangeEvent<HTMLInputElement>\); onClear\?\.\(\); \}\}/);
});

test('InputNumber reports Enter but has no clear icon', () => {
    const code = tsx('inputnumber');
    assert.match(code, /onPressEnter/);
    assert.doesNotMatch(code, /onClear/);
});
