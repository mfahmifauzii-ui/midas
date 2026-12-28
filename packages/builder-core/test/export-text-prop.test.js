// A text with a starting line that a prop also backs is drawn from the prop in the export, never from the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';

for (const [id, prop, slot] of [['antd-upload-item', 'fileName', 'fileName'], ['antd-profile', 'greeting', 'greeting'], ['antd-profile', 'role', 'role'], ['antd-page-header', 'title', 'title'], ['antd-section-header', 'title', 'title']]) {
    test(`${id}: ${prop} is the text the export draws`, () => {
        const model = modelFor(TEMPLATES.get(id));
        const name = componentNameOf(model.template);
        const { files } = generateComponent(model.template, model.binding, model.variables, name, model.frame, x => model.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding });
        assert.match(files[`${name}.tsx`], new RegExp(`-${slot}">\\{${prop}\\}</span>`));
    });
}
