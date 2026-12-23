// Popconfirm (roadmap Tahap 2): a trigger Button and a panel with real Cancel and OK Buttons. The export composes the Button component.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const popconfirm = TEMPLATES.get('antd-popconfirm');
/** A Button binding over collections of its own, as the file's Button master has. */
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
