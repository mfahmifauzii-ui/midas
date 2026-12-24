// The theme: Semantic's modes (Light | Dark). A stylesheet made for Play carries, per extra mode, the values that differ from the first mode on the root that says
// its mode (`data-theme`); the export's is not themed. A theme mode a caller names by collection id is read by the token resolver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { resolveTokens, THEME_COLLECTION } from '../src/behavior-engine/tokens.js';
import { modelFor } from './helpers/box-template.js';

const item = TEMPLATES.get('antd-menu-item');
const cssOf = (model, options) => generateComponent(item, model.binding, model.variables, 'MenuItem', model.frame, id => model.created.filter(n => n.parentId === id), options).files['MenuItem.css'];

test('a token reads the theme mode named by the collection id, else the collection\'s first mode', () => {
    const model = modelFor(item);
    const theme = model.variables.collections.find(c => c.name === THEME_COLLECTION);
    const modes = Object.fromEntries(Object.entries(model.binding.variables).map(([prop, id]) => [prop, model.variables.collections.find(c => c.id === id).modes[0].id]));
    const light = resolveTokens(item, model.binding, modes, model.variables).vars;
    const dark = resolveTokens(item, model.binding, { ...modes, [theme.id]: theme.modes.find(m => m.name === 'Dark').id }, model.variables).vars;
    assert.notDeepEqual(dark, light, 'the Dark mode changes a colour');
    assert.deepEqual(resolveTokens(item, model.binding, { ...modes, [theme.id]: theme.modes.find(m => m.name === 'Light').id }, model.variables).vars, light);
});

test('a themed stylesheet adds the Dark values on [data-theme]; an unthemed one has none', () => {
    const model = modelFor(item);
    const dark = model.variables.collections.find(c => c.name === THEME_COLLECTION).modes.find(m => m.name === 'Dark').id;
    const css = cssOf(model, { themes: true });
    const rule = new RegExp(`\\.antd-menu-item\\[data-menuTheme="[^"]+"\\]\\[data-size="[^"]+"\\]\\[data-theme="${dark}"\\] \\{\\n(  --[a-z-]+: [^;]+;\\n)+\\}`);
    assert.match(css, rule, 'a base rule with only the values that differ');
    assert.doesNotMatch(cssOf(model, {}), /data-theme/, 'an unthemed stylesheet has none');
    assert.doesNotMatch(cssOf(model), /data-theme/);
});

const codeOf = (model, options) => generateComponent(item, model.binding, model.variables, 'MenuItem', model.frame, id => model.created.filter(n => n.parentId === id), options).files['MenuItem.tsx'] ?? generateComponent(item, model.binding, model.variables, 'MenuItem', model.frame, id => model.created.filter(n => n.parentId === id), options).files['MenuItem.tsx'];

test('a themed export takes the mode as a theme prop and writes it on the root; an unthemed one has no such prop', () => {
    const model = modelFor(item);
    const themed = codeOf(model, { themes: true });
    assert.match(themed, /\btheme\b[,\s}]/);
    assert.match(themed, /data-theme=\{theme\}/);
    const plain = codeOf(model, {});
    assert.doesNotMatch(plain, /data-theme|\btheme\b/);
});

test('a file whose theme collection has one mode exports no theme prop, even when asked', () => {
    const model = modelFor(item);
    const single = { ...model.variables, collections: model.variables.collections.map(c => (c.name === THEME_COLLECTION ? { ...c, modes: c.modes.slice(0, 1) } : c)) };
    const code = generateComponent(item, model.binding, single, 'MenuItem', model.frame, id => model.created.filter(n => n.parentId === id), { themes: true }).files;
    assert.doesNotMatch(Object.values(code).join('\n'), /data-theme/);
});
