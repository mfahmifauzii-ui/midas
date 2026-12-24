// antd hasFeedback: every control with a field of its own shows its FormItem's status as an icon, and a turning arc while validating.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { componentNameOf } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

const out = id => {
    const model = modelFor(TEMPLATES.get(id));
    const result = generateComponent(model.template, model.binding, model.variables, componentNameOf(model.template), model.frame, x => model.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding });
    assert.deepEqual(result.problems, []);
    return { tsx: result.files[`${componentNameOf(model.template)}.tsx`], css: result.files[`${componentNameOf(model.template)}.css`], files: result.files };
};

for (const id of ['input', 'inputnumber', 'antd-select', 'antd-date-picker', 'antd-time-picker']) {
    test(`${id} draws the status icon, and a turning one while validating`, () => {
        const t = TEMPLATES.get(id);
        assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
        assert.deepEqual(t.props.feedback.options, ['none', 'success', 'warning', 'error', 'validating']);
        const { tsx, css } = out(id);
        assert.match(tsx, /feedbackValidating"/);
        assert.match(tsx, /data-feedback=\{feedback\}/);
        assert.match(css, new RegExp(`\\.${t.id}-feedbackValidating \\{[^}]*animation: midas-spin 1s linear infinite;`));
        assert.match(css, /@keyframes midas-spin/);
    });
}

test('FormItem hands the validating icon down', () => {
    assert.equal(TEMPLATES.get('formitem').slots[0].propagate.validateStatus.also.map.validating, 'validating');
    assert.match(out('formitem').files['formStatus.ts'], /'validating'/);
});
