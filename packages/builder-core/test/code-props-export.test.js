// antd props only the export takes: Drawer extra, Button autoInsertSpace, Avatar alt and onError, Calendar validRange.
import test from 'node:test';
import assert from 'node:assert/strict';
import { codeParamsOf, codePropsJsx } from '../src/behavior-engine/code-props-export.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

test('each template asks for its own props', () => {
    assert.deepEqual(codeParamsOf(TEMPLATES.get('button')), ['autoInsertSpace = true']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-avatar')), ['gap = 4', 'srcSet', 'crossOrigin', 'draggable', 'alt', 'onError']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-drawer')), ['push = true', 'resizable', 'extra']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-dialog')), []);
});

test('a label beside an icon stays as it is', () => {
    const jsx = codePropsJsx(TEMPLATES.get('button'), '<span className="button-label">{label}</span>');
    assert.match(jsx, /autoInsertSpace && !hasIcon && !loading/);
});

test('Spin covers content, Skeleton takes line widths, a line Progress its thickness', () => {
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-spin')), ['indicator', 'children', 'percent: percentProp = null']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-skeleton')), ['titleWidth', 'paragraphWidth']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-progress')), ['strokeWidth', 'percentPosition']);
});

test('Anchor and Breadcrumb declare their items as data', () => {
    assert.equal(TEMPLATES.get('antd-anchor').keyed.value, 'activeKey');
    assert.equal(TEMPLATES.get('antd-breadcrumb').keyed.static, true);
});

test('the Upload export holds its list and sends its files', async () => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const model = modelFor(TEMPLATES.get('antd-upload'));
    const code = generateComponent(model.template, model.binding, model.variables, 'Upload', model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files['Upload.tsx'];
    assert.match(code, /fileList\?: UploadFile\[\] \| ReactNode;/);
    assert.match(code, /customRequest\?:/);
    assert.match(code, /onFiles\?\.\(files\); void addFiles\(files\);/);
});

const exportOf = async (id, name) => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const model = modelFor(TEMPLATES.get(id));
    const out = generateComponent(model.template, model.binding, model.variables, name, model.frame, x => model.created.filter(n => n.parentId === x), { composed: other => modelFor(TEMPLATES.get(other)).binding });
    assert.deepEqual(out.problems, [], id);
    return out.files[`${name}.tsx`];
};

test('the Breadcrumb export takes params, itemRender and menus, and opens what it truncates', async () => {
    const code = await exportOf('antd-breadcrumb', 'Breadcrumb');
    assert.match(code, /params\?: Record<string, string>;/);
    assert.match(code, /itemRender\?:/);
    assert.match(code, /function CrumbMenu\(/);
    assert.match(code, /<CrumbMenu label="More"/);
});

test('the Anchor export follows the scroll and scrolls to its targets', async () => {
    const code = await exportOf('antd-anchor', 'Anchor');
    assert.match(code, /getCurrentAnchor\?:/);
    assert.match(code, /targetOffset\?: number;/);
    assert.match(code, /addEventListener\('scroll'/);
});
