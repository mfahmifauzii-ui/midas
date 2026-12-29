import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_TEMPLATES } from '../src/index.js';
import { DESIGN_SYSTEM_PAGES, designSystemPageName } from '../src/behavior-engine/design-system-pages.js';

const templates = [...BUILT_IN_TEMPLATES.values()];

test('every built-in template is on exactly one page, and the pages name no other id', () => {
    const listed = DESIGN_SYSTEM_PAGES.flatMap(([, ids]) => ids);
    assert.deepEqual([...listed].sort(), templates.map(t => t.id).sort());
});

test('a section goes to its group, a Custom template to its own page, any other frame nowhere', () => {
    assert.equal(designSystemPageName(templates, 'Icon Button'), 'Button');
    assert.equal(designSystemPageName(templates, 'Icons'), 'Icons');
    assert.equal(designSystemPageName([{ id: 'custom-x', name: 'X' }], 'X'), 'X');
    assert.equal(designSystemPageName(templates, 'My notes'), null);
});
