// The exported Upload: its drop area (and its Button box) picks and takes files and hands them to the host (onFiles). The export is compiled and run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { transformSync } from 'esbuild';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';

const model = modelFor(TEMPLATES.get('antd-upload'));
const out = generateComponent(TEMPLATES.get('antd-upload'), model.binding, model.variables, 'Upload', model.frame, id => model.created.filter(n => n.parentId === id));

/** The drop area element of one render of the exported component, and the files its callback got. */
function render(props) {
    const code = transformSync(out.files['Upload.tsx'], { loader: 'tsx', format: 'cjs', jsx: 'transform' }).code;
    const module = { exports: {} };
    const React = { createElement: (tag, attrs, ...children) => ({ tag, attrs: attrs ?? {}, children: children.flat(Infinity) }), Fragment: 'fragment', forwardRef: f => p => f(p, null) };
    new Function('module', 'exports', 'require', 'React', code)(module, module.exports, id => (id === 'react' ? React : {}), React);
    const got = [];
    const root = module.exports.Upload({ type: 'drag', ...props, onFiles: files => got.push(files.map(f => f.name)) });
    const find = el => (el?.attrs?.className === 'antd-upload-dragBox' ? el : (el?.children ?? []).map(find).find(Boolean));
    return { area: find(root), got };
}
const file = (name, type = '') => ({ name, type });
const drop = (area, files) => { let prevented = false; area.attrs.onDrop({ preventDefault: () => { prevented = true; }, dataTransfer: { files } }); return prevented; };

test('a drop hands the files to onFiles: one without multiple, all of them with it, only what accept names', () => {
    const one = render({});
    assert.equal(drop(one.area, [file('a.png'), file('b.png')]), true);
    assert.deepEqual(one.got, [['a.png']]);
    const many = render({ multiple: true, accept: '.pdf, image/*' });
    drop(many.area, [file('a.PDF'), file('b.jpg', 'image/jpeg'), file('c.exe')]);
    drop(many.area, [file('c.exe')]);
    assert.deepEqual(many.got, [['a.PDF', 'b.jpg']]);
});

test('a click or Enter on the area opens a file dialog and hands over what is chosen', () => {
    const made = [];
    globalThis.document = { createElement: () => { const input = { click: () => made.push(input) }; return input; } };
    try {
        const u = render({ multiple: true, accept: '.pdf' });
        u.area.attrs.onClick();
        u.area.attrs.onKeyDown({ key: 'Enter', preventDefault() {} });
        assert.equal(made.length, 2);
        assert.deepEqual([made[0].type, made[0].multiple, made[0].accept], ['file', true, '.pdf']);
        made[0].files = [file('a.pdf')];
        made[0].onchange();
        assert.deepEqual(u.got, [['a.pdf']]);
        assert.equal(u.area.attrs.tabIndex, 0);
        assert.equal(u.area.attrs.role, 'button');
    }
    finally { delete globalThis.document; }
});

test('a disabled upload takes no drop, opens no dialog and leaves the tab order', () => {
    const off = render({ disabled: true });
    assert.equal(drop(off.area, [file('a.png')]), true);
    off.area.attrs.onClick();
    assert.deepEqual(off.got, []);
    assert.equal(off.area.attrs.tabIndex, -1);
    assert.match(out.files['Upload.tsx'], /onFiles\?: \(files: File\[\]\) => void;/);
});

test('Max count keeps the last files a drop brings', () => {
    const capped = render({ multiple: true, maxCount: 2 });
    drop(capped.area, [file('a.png'), file('b.png'), file('c.png')]);
    assert.deepEqual(capped.got, [['b.png', 'c.png']]);
});
