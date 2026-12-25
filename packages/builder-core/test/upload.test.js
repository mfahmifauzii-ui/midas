// A file upload in Play: a click on the trigger or the drop area picks files, a drop brings them, and each file becomes a copy of an Upload Item the list holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadFiles, uploadPicker } from '../src/prototype/upload.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { playRootOf } from './helpers/play-root.js';
import { elementsOf } from './helpers/play-compute.js';

function card(name, size) {
    const attrs = new Map();
    const parts = [{ children: [], textContent: name }, { children: [], textContent: size }];
    const el = {
        parts,
        hasAttribute: n => attrs.has(n), setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n),
        style: { removeProperty() {} },
        querySelectorAll: () => parts,
        cloneNode: () => card(parts[0].textContent, parts[1].textContent),
        remove() { const i = el.parent.children.indexOf(el); if (i >= 0) el.parent.children.splice(i, 1); },
    };
    return el;
}
function upload({ multiple, directory, accept, disabled, names = ['old.pdf'] } = {}) {
    const rootAttrs = new Map([['data-upload-root', '']]);
    if (multiple) rootAttrs.set('data-upload-multiple', '');
    if (directory) rootAttrs.set('data-upload-directory', '');
    if (accept) rootAttrs.set('data-upload-accept', accept);
    if (disabled) rootAttrs.set('disabled', '');
    const box = { children: [], appendChild(c) { c.parent = box; box.children.push(c); } };
    for (const n of names) box.appendChild(card(n, '1 KB'));
    const root = { hasAttribute: n => rootAttrs.has(n), getAttribute: n => rootAttrs.get(n) ?? null, querySelector: () => box };
    const area = { closest: s => (s === '[data-upload-area]' ? area : root) };
    const outside = { closest: s => (s === '[data-upload-area]' ? null : root) };
    return { area, outside, box, names: () => box.children.map(c => c.parts[0].textContent), sizes: () => box.children.map(c => c.parts[1].textContent) };
}
const file = (name, size = 2048, type = '') => ({ name, size, type });

test('a picked file replaces the card in the list with its name and size', () => {
    const u = upload();
    assert.equal(uploadFiles(u.area, [file('a.png', 204800), file('b.png')]), true);
    assert.deepEqual(u.names(), ['a.png']);
    assert.deepEqual(u.sizes(), ['200 KB']);
});

test('Multiple adds a card for every file after the ones there', () => {
    const u = upload({ multiple: true });
    uploadFiles(u.area, [file('a.png', 500), file('b.zip', 1572864), file('c.iso', 3 * 1024 ** 3)]);
    assert.deepEqual(u.names(), ['old.pdf', 'a.png', 'b.zip', 'c.iso']);
    assert.deepEqual(u.sizes(), ['1 KB', '500 B', '1.5 MB', '3 GB']);
});

test('Accept keeps the files its extensions, types and families name', () => {
    const u = upload({ multiple: true, names: ['old.pdf'], accept: '.PDF, image/*, text/csv' });
    uploadFiles(u.area, [file('a.pdf'), file('b.jpg', 1, 'image/jpeg'), file('c.csv', 1, 'text/csv'), file('d.exe', 1, 'application/x-msdownload')]);
    assert.deepEqual(u.names(), ['old.pdf', 'a.pdf', 'b.jpg', 'c.csv']);
    const none = upload({ accept: '.pdf' });
    assert.equal(uploadFiles(none.area, [file('x.png')]), false);
    assert.deepEqual(none.names(), ['old.pdf']);
});

test('a list emptied by its remove icons still takes files; a disabled upload and a drop outside the area take none', () => {
    const u = upload();
    u.box.children[0].setAttribute('data-dismissed', '');
    uploadFiles(u.area, [file('a.png')]);
    assert.deepEqual(u.names(), ['a.png']);
    const off = upload({ disabled: true });
    assert.equal(uploadFiles(off.area, [file('a.png')]), false);
    assert.equal(uploadPicker(off.area), null);
    assert.equal(uploadFiles(u.outside, [file('z.png')]), false);
});

test('a click on the area asks for a file dialog with the upload\'s Multiple and Accept', () => {
    const u = upload({ multiple: true, accept: '.pdf' });
    assert.deepEqual(uploadPicker(u.area), { multiple: true, accept: '.pdf', directory: false });
    assert.equal(uploadPicker(u.outside), null);
});

test('Play marks the upload, its two triggers and its list; the Upload and its item validate', () => {
    for (const id of ['antd-upload', 'antd-upload-item']) assert.deepEqual(validateTemplateSchema(TEMPLATES.get(id), { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), [], id);
    const t = TEMPLATES.get('antd-upload');
    for (const [type, box] of [['select', 'antd-upload-selectBox'], ['drag', 'antd-upload-dragBox']]) {
        const els = elementsOf(playRootOf(t, { type, multiple: true, accept: '.pdf', maxCount: 2 }).root).map(e => e.el);
        assert.equal(els[0].attrs['data-upload-root'], '');
        assert.equal(els[0].attrs['data-upload-multiple'], '');
        assert.equal(els[0].attrs['data-upload-accept'], '.pdf');
        assert.equal(els[0].attrs['data-upload-max'], '2');
        const area = els.find(e => 'data-upload-area' in e.attrs);
        assert.equal(area.attrs.class, box, type);
        assert.equal(area.style.cursor, 'pointer');
        assert.equal(els.filter(e => 'data-upload' in e.attrs).map(e => e.attrs.class).join(), 'antd-upload-listBox');
    }
});

test('an Upload Item draws its name, the one text Play writes', () => {
    const texts = elementsOf(playRootOf(TEMPLATES.get('antd-upload-item'), {}).root).map(e => e.el.text).filter(Boolean);
    assert.deepEqual(texts, ['document.pdf']);
});

test('Max count keeps the last files', () => {
    const u = upload({ multiple: true, names: ['a.pdf'] });
    u.area.closest('[data-upload-area]');
    const root = u.area.closest('[data-upload-root]');
    const attrs = root.getAttribute;
    root.getAttribute = n => (n === 'data-upload-max' ? '2' : attrs(n));
    uploadFiles(u.area, [file('b.pdf'), file('c.pdf')]);
    assert.deepEqual(u.names(), ['b.pdf', 'c.pdf']);
});

test('a directory upload (antd directory) picks a folder and takes every file in it', () => {
    const u = upload({ directory: true });
    assert.deepEqual(uploadPicker(u.area), { multiple: true, accept: '', directory: true });
    assert.deepEqual(uploadPicker(upload().area), { multiple: false, accept: '', directory: false });
    uploadFiles(u.area, [file('a.png'), file('b.png')]);
    assert.deepEqual(u.names(), ['old.pdf', 'a.png', 'b.png'], 'every file of the folder, after the ones there');
    const t = TEMPLATES.get('antd-upload');
    assert.equal(t.slots.find(s => s.id === 'fileList').upload.directory, 'directory');
    assert.ok(JSON.stringify(playRootOf(t, { directory: true }).root).includes('"data-upload-directory":""'));
    assert.ok(!JSON.stringify(playRootOf(t, {}).root).includes('data-upload-directory'));
});
