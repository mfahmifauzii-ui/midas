// Result (antd Result): status icon, title, sub title, extra actions and a content box; 404, 403 and 500 draw no icon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { iconRoleOf } from '../src/behavior-engine/icon-set.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';
import { playRootOf } from './helpers/play-root.js';

const result = TEMPLATES.get('antd-result');

test('Result is registered and valid, with antd statuses', () => {
    assert.deepEqual(validateTemplateSchema(result, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    assert.deepEqual(result.props.status.options, ['success', 'error', 'info', 'warning', '404', '403', '500']);
    assert.equal(result.props.status.default, 'info');
});

test('the four statuses with an icon take their glyph; 404, 403 and 500 draw none', () => {
    const def = result.icons[0];
    for (const [status, role] of [['success', 'alertSuccess'], ['error', 'alertError'], ['info', 'alertInfo'], ['warning', 'alertWarning']]) {
        const props = resolveProps(result, { status });
        assert.equal(props.iconShown, true, status);
        assert.equal(iconRoleOf(def, props), role);
    }
    for (const status of ['404', '403', '500']) assert.equal(resolveProps(result, { status }).iconShown, false, status);
});

test('each status takes its colour by a marker, and the export and Play say which', () => {
    const model = modelFor(result);
    const out = generateComponent(result, model.binding, model.variables, componentNameOf(result), model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding });
    assert.deepEqual(out.problems, []);
    const css = out.files['Result.css'], tsx = out.files['Result.tsx'];
    for (const s of ['success', 'error', 'warning']) {
        const colour = css.match(new RegExp(`--antd-result-icon-${s}: (#[0-9a-f]+);`))[1];
        assert.match(css, new RegExp(`\\[data-is-${s}\\] \\{\\n  --antd-result-icon: ${colour};`), s);
    }
    assert.match(tsx, /status\?: 'success' \| 'error' \| 'info' \| 'warning' \| '404' \| '403' \| '500';/);
    assert.match(tsx, /iconShown && /);
    assert.equal(playRootOf(result, { status: 'error' }).root.attrs['data-is-error'], true);
    assert.equal('data-is-error' in playRootOf(result, { status: '404' }).root.attrs, false);
});

test('the title and the sub title fill the width and are centred, on the canvas and in the export', () => {
    for (const id of ['title', 'subTitle']) {
        const slot = result.anatomy.find(s => s.id === id);
        assert.deepEqual([slot.fill, slot.align], [true, 'center']);
    }
    const model = modelFor(result);
    const css = generateComponent(result, model.binding, model.variables, 'Result', model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files['Result.css'];
    assert.match(css, /\.antd-result-title \{[^}]*text-align: center;/);
    assert.match(css, /\.antd-result-subTitle \{[^}]*text-align: center;/);
});
