import { popupOffsetOf } from '../src/behavior-engine/popup-frame.js';
// Popconfirm (roadmap Tahap 2): a trigger Button and a panel with real Cancel and OK Buttons. The export composes the Button component.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { composedWrites } from '../src/behavior-engine/compose.js';
import { closeOnPress } from '../src/prototype/popup.js';
import { modelFor } from './helpers/box-template.js';

const popconfirm = TEMPLATES.get('antd-popconfirm');
/** A Button binding over collections of its own, as the file's Button master has. */
const buttonBinding = variables => {
    const out = { variables: {} };
    for (const prop of ['variant', 'color', 'size']) {
        const def = TEMPLATES.get('button').props[prop];
        const id = `button-${prop}`;
        // Mode names as the file has them: capitalised.
        variables.collections.push({ id, name: `Button ${prop}`, modes: def.modes.map(name => ({ id: `${id}-${name}`, name: name[0].toUpperCase() + name.slice(1) })) });
        out.variables[prop] = id;
    }
    return out;
};
const generate = (withButton = true) => {
    const model = modelFor(popconfirm);
    const button = buttonBinding(model.variables);
    const out = generateComponent(popconfirm, model.binding, model.variables, 'Popconfirm', model.frame, id => model.created.filter(n => n.parentId === id), withButton ? { composed: () => button } : {});
    return { out, button, model };
};

test('the export imports the Button and draws Cancel and OK with it', () => {
    const { out, button, model } = generate();
    assert.deepEqual(out.problems, []);
    const tsx = out.files['Popconfirm.tsx'];
    assert.match(tsx, /import \{ Button, type ButtonProps \} from '\.\/Button';/);
    assert.match(tsx, /<Button [^\n]*label=\{okText\}/);
    assert.match(tsx, /<Button [^\n]*label=\{cancelText\}/);
    // The OK look follows okType: the Button's mode ids, by name.
    assert.ok(tsx.includes('"primary":{"variant":"button-variant-solid","color":"button-color-primary"}'), 'the look of okType');
    assert.equal(button.variables.size, 'button-size');
    // The composed slots are not host props.
    assert.doesNotMatch(tsx, /okButton\?: ReactNode/);
    for (const prop of ['onConfirm', 'onCancel', 'okButtonProps', 'cancelButtonProps', 'onPopupClick', 'onOpenChange']) assert.match(tsx, new RegExp(`\\b${prop}\\?:`), prop);
    const parsed = ts.transpileModule(tsx, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true });
    assert.deepEqual(parsed.diagnostics, []);
});

test('without the Button binding the export reports it', () => {
    assert.match(JSON.stringify(generate(false).out.problems), /no-composed-binding/);
});

test('the panel is not a list of options, and the arrow and the twelve placements are stylesheet rules', () => {
    const { out } = generate();
    assert.doesNotMatch(out.files['Popconfirm.tsx'], /tabindex/);
    const css = out.files['Popconfirm.css'];
    for (const option of popconfirm.props.placement.options) assert.ok(css.includes(`[data-popup-placement="${option}"]`), option);
    assert.match(css, /\[data-popup-placement="left-top"\] \.antd-popconfirm-panelBox \{ right: 100%; top: 0;/);
    assert.match(css, /\.antd-popconfirm\[data-no-arrow\] \.antd-popconfirm-panelBox::after \{ display: none; \}/);
});

test('a composed slot says what the Popconfirm writes on its Button: the text, and the Variant and Color of okType', () => {
    const [cancel, ok] = popconfirm.slots.filter(s => s.compose);
    assert.deepEqual(composedWrites(ok, { okText: 'Yes', okType: 'dashed' }), { props: { label: 'Yes' }, modes: { variant: 'dashed', color: 'default' } });
    assert.deepEqual(composedWrites(cancel, { cancelText: 'No' }), { props: { label: 'No' }, modes: {} });
});

test('a click on a Cancel or OK closes the panel that holds it, and only that', () => {
    const root = { removed: [], removeAttribute(a) { this.removed.push(a); }, hasAttribute: () => true };
    const box = { getAttribute: () => 'data-open', contains: () => false, closest: sel => (sel === '[data-press-root]' ? root : null) };
    const target = hit => ({ closest: sel => (sel === '[data-popup]' ? box : hit ? {} : null) });
    closeOnPress(target(false));
    assert.deepEqual(root.removed, []);
    closeOnPress(target(true));
    assert.deepEqual(root.removed, ['data-open']);
});

test('point at center moves a corner placement so the arrow sits over the trigger\'s middle, on the canvas and in the export', () => {
    const root = { w: 100, h: 40 }, box = { w: 200, h: 80 };
    assert.deepEqual(popupOffsetOf('top-left', root, box, 4, 16), { x: 34, y: -84 });
    assert.deepEqual(popupOffsetOf('bottom-right', root, box, 4, 16), { x: -134, y: 44 });
    assert.deepEqual(popupOffsetOf('left-top', root, box, 4, 16), { x: -204, y: 4 });
    assert.deepEqual(popupOffsetOf('top', root, box, 4, 16), popupOffsetOf('top', root, box, 4));
    const css = generate().out.files['Popconfirm.css'];
    assert.match(css, /\.antd-popconfirm\[data-point-center\]\[data-popup-placement="top-left"\] \.antd-popconfirm-panelBox \{ left: calc\(50% - var\(--antd-popconfirm-arrow-size\) \* 2\); \}/);
});

test('an export used with no Size still has one: the variable props default to the master\'s mode', () => {
    const { out, model } = generate();
    const sizes = model.variables.collections.find(c => c.id === model.binding.variables.size);
    const md = sizes.modes.find(m => m.name.toLowerCase() === popconfirm.props.size.defaultMode);
    assert.ok(out.files['Popconfirm.tsx'].includes(`size = "${md.id}",`));
});
