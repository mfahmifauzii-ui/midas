import test from 'node:test';
import assert from 'node:assert/strict';
import { componentNameOf, libraryPackage, TEMPLATES } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';
import { sampleDataOf, themedByAncestor } from '../src/library/library-templates.js';

/** A published snapshot holding a master of each named template. */
function snapshotOf(ids) {
    const models = ids.map(id => ({ template: TEMPLATES.get(id), ...modelFor(TEMPLATES.get(id)) }));
    const components = models.map(m => {
        const root = { ...m.frame, parentId: null, component: true, behavior: m.binding };
        return { id: root.id, name: componentNameOf(m.template), set: false, nodes: [root, ...m.created] };
    });
    // Each model numbers its own variables: one snapshot needs them in one store, so a single template per call keeps them apart.
    return { components, variables: models[0].variables };
}
const build = ids => libraryPackage(snapshotOf(ids), { packageName: '@midas/t', version: '1.0.1', libraryName: 'T' });

test('a template master is published as the template export: every prop, its states and its stylesheet', () => {
    const out = build(['button']);
    const [button] = out.components;
    assert.equal(button.exportName, 'Button');
    assert.equal(button.interactive, true);
    const props = Object.fromEntries(button.props.map(p => [p.name, p]));
    assert.equal(props.variant.type, 'enum');
    assert.ok(Object.keys(props.size.values).length >= 5);
    assert.equal(typeof props.size.def, 'string'); // the master's own mode
    assert.equal(props.disabled.type, 'boolean');
    assert.equal(props.label.type, 'string');
    assert.match(out.files['src/templates/Button.tsx'], /<Tag\b/);
    assert.doesNotMatch(out.files['src/templates/Button.tsx'], /import '\.\/Button\.css'/); // the package has one stylesheet
    assert.match(out.files['src/behavior/index.ts'], /export \{ Button \} from '\.\.\/templates\/Button';/);
    assert.match(out.files['dist/templates/Button.d.ts'], /export type ButtonProps/);
    assert.match(out.templateCss, /\.button\[[^{]*:hover/);
});

test('a mode goes by its name: size="md", and data-theme="dark" on an ancestor switches a component', () => {
    const snap = snapshotOf(['button']);
    const coll = snap.variables.collections.find(c => c.name === 'Semantic');
    const light = coll.modes[0];
    coll.modes = [{ ...light, name: 'Light' }, { id: 'x2', name: 'Dark' }];
    for (const i of snap.variables.items.filter(i => i.collectionId === coll.id)) i.values.x2 = i.type === 'color' ? '#010203' : i.values[light.id];
    const out = libraryPackage(snap, { packageName: '@midas/t', version: '1.0.1', libraryName: 'T' });
    const size = out.components[0].props.find(p => p.name === 'size');
    assert.ok(Object.keys(size.values).includes(size.def));
    const sizes = snap.variables.collections.find(c => c.name.endsWith('Size')).modes.map(m => m.name.toLowerCase());
    assert.ok(sizes.includes(size.def), size.def);
    assert.match(out.templateCss, /\[data-theme="dark"\] \.button\[/);
});

test('a component drawn from data gets sample data to try it with; a container gets content', () => {
    assert.deepEqual(sampleDataOf('Select', '  options?: SelectItem[];\n  children?: ReactNode;\n').map(p => p.name), ['options']);
    assert.deepEqual(sampleDataOf('Table', '  columns?: TableColumn[];\n  dataSource?: any[];\n').map(p => p.name), ['columns', 'dataSource']);
    assert.deepEqual(sampleDataOf('Card', '  children?: ReactNode;\n').map(p => p.name), ['children']);
    assert.deepEqual(sampleDataOf('Button', '  label?: string;\n'), []);
});

test('a theme selector list is cut at its own commas only, never inside :is()', () => {
    const css = '.a[data-theme="dark"]:is(:focus-visible, [data-active]) {\n  color: red;\n}\n';
    assert.equal(themedByAncestor(css), '.a[data-theme="dark"]:is(:focus-visible, [data-active]), [data-theme="dark"] .a:is(:focus-visible, [data-active]) {\n  color: red;\n}\n');
});

test('a component that is empty on its own is shown holding published components', () => {
    const [items] = sampleDataOf('List', '  items?: ReactNode;\n', new Set(['ListItem']));
    assert.equal(items.demo.length, 3);
    assert.equal(items.demo[0].$, 'ListItem');
    assert.deepEqual(sampleDataOf('List', '  items?: ReactNode;\n', new Set()), []); // not published: nothing to hold
});

test('a template component says the group of related components it belongs to, and its place in the docs', () => {
    const [button] = build(['button']).components;
    assert.deepEqual(button.group, { name: 'Button', order: 0 });
});

test('a component that would show nothing on its own starts with sample content in the docs', () => {
    const names = list => list.map(p => [p.name, p.type]);
    const all = new Set(['Button', 'Input', 'FormItem']);
    assert.deepEqual(names(sampleDataOf('Image', '  src?: string | null;\n', all)), [['src', 'string']]);
    assert.deepEqual(names(sampleDataOf('Upload', '  trigger?: ReactNode;\n', all)), [['trigger', 'node']]);
    assert.deepEqual(names(sampleDataOf('Form', '  children?: ReactNode;\n  actions?: ReactNode;\n', all)), [['children', 'node'], ['actions', 'node']]);
});

test('a library icon put into an icon slot takes the size of the slot', () => {
    const out = build(['button']);
    assert.match(out.templateCss, /\.button-iconStart>svg\.mds-icon[^{]*\{width:100%;height:100%\}/);
});
