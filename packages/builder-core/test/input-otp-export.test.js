// The exported Input OTP draws its cells from length and value, and takes typing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';

const files = () => {
    const model = modelFor(TEMPLATES.get('antd-input-otp'));
    return generateComponent(model.template, model.binding, model.variables, 'InputOTP', model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files;
};

test('the export draws a Code Cell for each place, masked when mask is on', () => {
    const code = files()['InputOTP.tsx'];
    assert.match(code, /import \{ CodeCell \} from '\.\/CodeCell';/);
    assert.match(code, /Array\.from\(\{ length: length \}/);
    assert.match(code, /char=\{chars\[i\] \? \(mask \? "\\u2022" : chars\[i\]\) : ""\}/);
    assert.match(code, /\[children \?\? cells\]/);
});

test('each cell has a field of its own, so a phone shows its keyboard and a code can be filled in', () => {
    const code = files()['InputOTP.tsx'];
    assert.match(code, /onChange\?: \(value: string\) => void;/);
    assert.match(code, /formatter\?: \(value: string\) => string;/);
    assert.match(code, /<input className="antd-input-otp-field" data-otp-field=""/);
    assert.match(code, /autoComplete=\{i === 0 \? "one-time-code" : "off"\}/);
    assert.match(code, /onPaste=\{cellPaste\(i\)\}/);
    assert.match(files()['InputOTP.css'], /\.antd-input-otp-field \{[^}]*position: absolute;/);
});

test('the separator is a node, or a function of its place', () => {
    const code = files()['InputOTP.tsx'];
    assert.match(code, /separator\?: ReactNode \| \(\(index: number\) => ReactNode\);/);
    assert.match(code, /typeof separator === "function" \? separator\(i - 1\) : separator/);
});

test('without a Code Cell master the export takes the cells as children only', () => {
    const model = modelFor(TEMPLATES.get('antd-input-otp'));
    const out = generateComponent(model.template, model.binding, model.variables, 'InputOTP', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.doesNotMatch(out.files['InputOTP.tsx'], /CodeCell/);
});
