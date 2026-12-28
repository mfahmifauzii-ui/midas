// Defects the Tahap 3 review found in the Select's export and Play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { popupKey } from '../src/prototype/popup.js';
import { instanceFor, modelFor } from './helpers/box-template.js';
import { toDomTree } from '../src/prototype/dom-tree.js';

const code = () => {
    const model = modelFor(TEMPLATES.get('antd-select'));
    return generateComponent(model.template, model.binding, model.variables, 'Select', model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files['Select.tsx'];
};

test('the exported list stays open after a pick while the Select holds many', () => {
    assert.match(code(), /if \(true && !multi && !\(e\.target as Element\)\.closest/);
});

test('a typed token finds a grouped option, whatever its case', () => {
    assert.match(code(), /const found = flat\?\.find\(o => !o\.heading && String\(o\.label\)\.toLowerCase\(\) === part\.toLowerCase\(\)\)\?\.value \?\? part;/);
});

test('Backspace in an empty field takes the last chosen value off', () => {
    assert.match(code(), /e\.key === "Backspace" && query === ""/);
    let clicked = 0;
    const option = on => ({ style: { display: '' }, hasAttribute: n => n === 'data-toggle' || (on && n === 'data-active'), getAttribute: () => 'data-active', click: () => { clicked++; } });
    const options = [option(true), option(false)];
    const box = { children: options, hasAttribute: n => n === 'data-mirror-many', getAttribute: () => 'data-open', closest: () => ({ hasAttribute: () => true }) };
    const input = { value: '', hasAttribute: n => n === 'data-popup-query', closest: () => ({ querySelector: () => box }) };
    popupKey({ querySelectorAll: () => [box] }, 'Backspace', input);
    assert.equal(clicked, 1);
});

test('Play draws the trigger text a chosen multiple Select hides, so the search field has its place', () => {
    const template = TEMPLATES.get('antd-select');
    const model = modelFor(template);
    const nodes = instanceFor(model, { mode: 'multiple', blank: false });
    const text = nodes.find(n => n.type === 'text' && n.name === 'triggerText');
    text.visible = false;
    const { root } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [model.frame, ...model.created, ...nodes] }], variables: model.variables, assets: {} }, nodes[0].id);
    const walk = n => [n, ...(n.children ?? []).flatMap(walk)];
    assert.equal(walk(root).filter(n => n.attrs?.['data-mirror-to'] !== undefined).length, 1);
});

test('a chip cuts only a text label, and one the host keeps comes back after its close', () => {
    assert.match(code(), /typeof labelOf\(o\) === "string" && \(labelOf\(o\) as string\)\.length > maxTagTextLength/);
    assert.match(code(), /key=\{`\$\{o\.value\}-\$\{closes\}`\}/);
});
