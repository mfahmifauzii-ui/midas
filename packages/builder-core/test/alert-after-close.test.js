import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('antd Alert afterClose: the export calls it once the closed alert is gone', () => {
    const tpl = TEMPLATES.get('antd-alert'), m = modelFor(tpl);
    assert.deepEqual(validateTemplateSchema(tpl, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const out = generateComponent(tpl, m.binding, m.variables, 'Alert', m.frame, x => m.created.filter(n => n.parentId === x));
    const tsx = out.files['Alert.tsx'];
    assert.match(tsx, /afterClose\?: \(\) => void;/);
    assert.match(tsx, /useEffect\(\(\) => \{ if \(dismissed\) afterClose\?\.\(\); \}, \[dismissed\]\);/);
    assert.ok(tsx.indexOf('if (dismissed) afterClose') < tsx.indexOf('if (dismissed) return null;'), 'a hook comes before the early return');
});
