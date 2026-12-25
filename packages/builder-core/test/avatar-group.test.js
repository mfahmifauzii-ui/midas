// Avatar Group (antd Avatar.Group) and the Badge over its children (antd's Badge with children): the schemas, the corner rule and the max of a box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const exported = id => {
    const model = modelFor(get(id));
    return generateComponent(get(id), model.binding, model.variables, get(id).name.replace(/\W/g, ''), model.frame, n => model.created.filter(c => c.parentId === n));
};

test('Avatar Group: overlapping Avatars that follow its Size and Shape, four to start, the rest past Max count behind a "+N"', () => {
    const group = get('antd-avatar-group');
    assert.deepEqual(validateTemplateSchema(group, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(templateDependencies(group, [...TEMPLATES.values()]), ['antd-avatar']);
    const [items] = group.slots;
    assert.deepEqual([items.start, items.box, items.seed[0].follow, items.seed[0].props], [4, 'itemsBox', { size: 'size', shape: 'shape' }, { grouped: true }]);
    assert.deepEqual(items.maxBy, { prop: 'maxCount', box: 'moreBox', text: 'moreText' });
    assert.equal(group.tokenRoles.overlap, 'gap-overlap-avatar');
    // In a group an Avatar's border takes the group's colour; alone it is clear.
    const avatar = get('antd-avatar');
    assert.deepEqual([avatar.tokenRoles.border, avatar.tokenRoles['border-group'], avatar.persistentStates.grouped.tokens], ['transparent', 'bg', { border: 'border-group' }]);
});

test('the Avatar Group export shows the first Max count children and a "+N" for the rest', () => {
    const out = exported('antd-avatar-group');
    assert.deepEqual(out.problems, []);
    const tsx = out.files['AvatarGroup.tsx'];
    assert.match(tsx, /import \{ [^}]*Children[^}]* \} from 'react'/);
    assert.match(tsx, /Children\.toArray\(children\)\.slice\(0, Number\(maxCount\)\)/);
    assert.match(tsx, /Children\.count\(children\) > Number\(maxCount\) && <div className="antd-avatar-group-moreBox">/);
    assert.match(tsx, /\{`\+\$\{Children\.count\(children\) - Number\(maxCount\)\}`\}/);
});

test('a Badge with children holds them in childBox, an Avatar to start, and puts its count or dot on the top-right corner', () => {
    const badge = get('antd-badge');
    assert.deepEqual(badge.slots.map(s => [s.id, s.parent, s.seed[0].template]), [['element', 'childBox', 'antd-avatar']]);
    assert.deepEqual(badge.anatomy.filter(a => a.onCorner).map(a => a.id), ['pill', 'dot']);
    const out = exported('antd-badge');
    assert.deepEqual(out.problems, []);
    const css = out.files['Badge.css'];
    assert.match(css, /\.antd-badge\[data-has-children\] > \.antd-badge-pill \{\n  position: absolute;\n  top: 0;\n  right: 0;\n  transform: translate\(50%, -50%\);\n\}/);
    assert.match(css, /\.antd-badge \{[^}]*position: relative;/);
    assert.match(out.files['Badge.tsx'], /\{\(hasChildren === true\) && <div className="antd-badge-childBox">\n\s+<div className="antd-badge-element">\{children\}<\/div>/);
});

test('onCorner must be a frame of the root named by a boolean marker', () => {
    const badge = get('antd-badge');
    const broken = { ...badge, anatomy: badge.anatomy.map(a => (a.id === 'dot' ? { ...a, onCorner: 'count' } : a)) };
    assert.ok(validateTemplateSchema(broken).some(p => p.includes('onCorner')));
});
