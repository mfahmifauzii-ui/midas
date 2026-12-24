// FormItem hands its validate status to the control inside it in the export, as antd does with context.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { componentNameOf } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

const files = id => {
    const model = modelFor(TEMPLATES.get(id));
    return generateComponent(model.template, model.binding, model.variables, componentNameOf(model.template), model.frame, x => model.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding }).files;
};

test('FormItem provides its status around the control', () => {
    const out = files('formitem'), code = out['FormItem.tsx'];
    assert.match(code, /import \{ FormStatusContext, FormFeedbackContext, FormValueContext \} from '\.\/formStatus';/);
    assert.match(code, /<FormStatusContext\.Provider value=\{validateStatus === "warning" \|\| validateStatus === "error" \? validateStatus : undefined\}>/);
    assert.match(out['formStatus.ts'], /createContext<'error' \| 'warning' \| undefined>\(undefined\)/);
});

for (const id of ['input', 'inputnumber', 'antd-autocomplete', 'antd-select', 'antd-input-otp', 'antd-date-picker', 'antd-time-picker']) {
    test(`${id} takes the status of its FormItem unless it is given one`, () => {
        const out = files(id), code = out[`${componentNameOf(TEMPLATES.get(id))}.tsx`];
        assert.match(code, /status: statusProp/);
        assert.match(code, /const status = statusProp \?\? FORM_STATUS\[useContext\(FormStatusContext\) \?\? ""\] \?\? /);
        assert.match(code, /const FORM_STATUS: Record<string, string> = \{[^}]*"error":"[^"]+"/);
        assert.ok(out['formStatus.ts']);
    });
}
