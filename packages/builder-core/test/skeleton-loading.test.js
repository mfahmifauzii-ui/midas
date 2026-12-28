import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('antd Skeleton loading: the export draws its children instead once loading is false', () => {
    const tpl = TEMPLATES.get('antd-skeleton'), m = modelFor(tpl);
    const out = generateComponent(tpl, m.binding, m.variables, 'Skeleton', m.frame, x => m.created.filter(n => n.parentId === x));
    const tsx = out.files['Skeleton.tsx'];
    assert.match(tsx, /\n  loading\?: boolean;\n  children\?: ReactNode;/);
    assert.match(tsx, /loading = true, component?|loading = true, children/);
    assert.match(tsx, /if \(loading === false\) return <>\{children\}<\/>;/);
});
