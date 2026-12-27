// Cascader: a flat list of options with a level; Play shows one column per level and the children of the chosen path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { cascadeLayout, cascadePick, cascadeSearch } from '../src/prototype/cascade.js';
import { applyMirror } from '../src/prototype/mirror.js';

test('the Cascader and its option validate; the popup is columns, the path is joined by a slash', async () => {
    const t = TEMPLATES.get('antd-cascader'), option = TEMPLATES.get('antd-cascader-option');
    for (const x of [t, option]) assert.deepEqual(validateTemplateSchema(x, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), [], x.id);
    assert.equal(t.popups[0].columns, 3);
    assert.equal(t.popups[0].closeOnPick, false);
    assert.deepEqual(t.slots[0].multiple, { separator: ' / ', empty: 'Select' });
    assert.equal(option.props.level.dataAttr, true);
    const { modelFor } = await import('./helpers/box-template.js');
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const model = modelFor(t);
    const out = generateComponent(t, model.binding, model.variables, componentNameOf(t), model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    const css = out.files[Object.keys(out.files).find(n => n.endsWith('.css'))];
    // antd's menus: a row of columns, each scrolling on its own, a line before each after the first.
    assert.match(css, /\.antd-cascader\[data-open\] [^{]+ \{ display: flex; flex-direction: row;/);
    assert.match(css, /> \.antd-cascader-column \{ display: flex; flex-direction: column; flex: 1 0 auto; box-sizing: border-box; min-width: var\(--antd-cascader-column-width\); height: var\(--antd-cascader-column-height\); padding: [^;]+; overflow-y: auto; \}/);
    assert.match(css, /\.antd-cascader-column \+ \.antd-cascader-column \{ border-inline-start:/);
});

function option(text, level, on = false) {
    const attrs = new Map([['data-level', String(level)]]);
    if (on) attrs.set('data-active', '');
    const label = { textContent: text };
    const style = new Map();
    return {
        text, parentElement: null,
        hasAttribute: n => attrs.has(n), getAttribute: n => (n === 'data-toggle' ? 'data-active' : attrs.get(n) ?? null),
        setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n), querySelector: () => label,
        style: { set display(v) { style.set('display', v); }, get display() { return style.get('display') ?? ''; }, removeProperty: n => style.delete(n) },
    };
}
function list(spec, change = false) {
    const items = spec.map(([text, level, on]) => option(text, level, on));
    const rootAttrs = new Map([['data-open', '']]);
    const target = { textContent: '' };
    const boxAttrs = new Map([['data-cascade', ''], ['data-popup', 'data-open'], ['data-mirror-label', 'label'], ['data-mirror-join', ' / '], ['data-mirror-empty', 'Select'], ...(change ? [['data-cascade-change', '']] : [])]);
    const root = { removeAttribute: n => rootAttrs.delete(n), hasAttribute: n => rootAttrs.has(n) };
    const box = { children: items, style: { removeProperty() {} }, hasAttribute: n => boxAttrs.has(n), getAttribute: n => boxAttrs.get(n) ?? null, setAttribute: (n, v) => boxAttrs.set(n, v), removeAttribute: n => boxAttrs.delete(n), closest: () => root, parentElement: { querySelector: () => target } };
    for (const i of items) i.parentElement = box;
    return { items, box, root, target, shown: () => items.filter(i => i.style.display !== 'none').map(i => i.text) };
}
// Asia > (China, Japan > (Tokyo)), Europe > (France)
const SPEC = [['Asia', 1], ['China', 2], ['Japan', 2], ['Tokyo', 3], ['Europe', 1], ['France', 2]];

test('only the first level shows until a path is chosen; a choice shows its children', () => {
    const f = list(SPEC);
    cascadeLayout(f.box);
    assert.deepEqual(f.shown(), ['Asia', 'Europe']);
    f.items[0].setAttribute('data-active', '');
    cascadePick(f.items[0]);
    assert.deepEqual(f.shown(), ['Asia', 'China', 'Japan', 'Europe']);
    assert.equal(f.root.hasAttribute('data-open'), true);
});

test('choosing a sibling clears the other and what was under it; a leaf closes the popup and the trigger shows the path', () => {
    const f = list(SPEC);
    for (const i of [0, 2]) { f.items[i].setAttribute('data-active', ''); cascadePick(f.items[i]); }
    assert.deepEqual(f.shown(), ['Asia', 'China', 'Japan', 'Tokyo', 'Europe']);
    f.items[4].setAttribute('data-active', '');
    cascadePick(f.items[4]);
    assert.equal(f.items[0].hasAttribute('data-active'), false);
    assert.equal(f.items[2].hasAttribute('data-active'), false);
    assert.deepEqual(f.shown(), ['Asia', 'Europe', 'France']);
    f.items[5].setAttribute('data-active', '');
    assert.equal(cascadePick(f.items[5]), true);
    assert.equal(f.root.hasAttribute('data-open'), false);
    applyMirror(f.items[5]);
    assert.equal(f.target.textContent, 'Europe / France');
});

test('a second click on the chosen option keeps it chosen', () => {
    const f = list(SPEC);
    f.items[0].setAttribute('data-active', '');
    cascadePick(f.items[0]);
    f.items[0].removeAttribute('data-active');
    cascadePick(f.items[0]);
    assert.equal(f.items[0].hasAttribute('data-active'), true);
    assert.equal(cascadePick({ parentElement: { hasAttribute: () => false } }), false);
});

test('without changeOnSelect (antd) a parent chosen writes nothing; with it the path so far is written', () => {
    const off = list(SPEC);
    off.items[0].setAttribute('data-active', '');
    cascadePick(off.items[0]);
    assert.equal(applyMirror(off.items[0]), false);
    assert.equal(off.target.textContent, '');
    const on = list(SPEC, true);
    on.items[0].setAttribute('data-active', '');
    cascadePick(on.items[0]);
    applyMirror(on.items[0]);
    assert.equal(on.target.textContent, 'Asia');
});

test("antd's showSearch: a query keeps the leaf paths that hold it, each showing its path; picking one chooses the whole path and brings the columns back", () => {
    const f = list(SPEC);
    assert.equal(cascadeSearch(f.box, 'tok'), 1);
    assert.deepEqual(f.shown(), ['Tokyo']);
    assert.equal(f.items[3].querySelector().textContent, 'Asia / Japan / Tokyo');
    assert.equal(cascadeSearch(f.box, 'a'), 3, 'China, Tokyo and France sit under a path with an a; Japan has children and is no match');
    cascadeSearch(f.box, 'tok');
    cascadePick(f.items[3]);
    assert.deepEqual(f.items.map(i => i.hasAttribute('data-active')), [true, false, true, true, false, false]);
    assert.equal(f.items[3].querySelector().textContent, 'Tokyo');
    assert.equal(f.box.hasAttribute('data-cascade-search'), false);
    assert.equal(f.root.hasAttribute('data-open'), false);
});

test('an empty query brings every label and the columns back', () => {
    const f = list(SPEC);
    cascadeSearch(f.box, 'fra');
    cascadeSearch(f.box, '');
    assert.equal(f.items[5].querySelector().textContent, 'France');
    assert.deepEqual(f.shown(), ['Asia', 'Europe']);
});
