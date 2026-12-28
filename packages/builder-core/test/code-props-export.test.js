// antd props only the export takes: Drawer extra, Button autoInsertSpace, Avatar alt and onError, Calendar validRange.
import test from 'node:test';
import assert from 'node:assert/strict';
import { codeParamsOf, codePropsJsx } from '../src/behavior-engine/code-props-export.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

test('each template asks for its own props', () => {
    assert.deepEqual(codeParamsOf(TEMPLATES.get('button')), ['autoInsertSpace = true']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-avatar')), ['alt', 'onError']);
    assert.deepEqual(codeParamsOf(TEMPLATES.get('antd-drawer')), ['extra']);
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
