// Export parity for the layout components (Space, Space Compact, Flex, Row and Col): the exported JSX and CSS, rendered with React in a
// window as wide as the canvas frame, puts each item where the canvas puts it. The items are plain boxes of the canvas items' sizes (a
// Row's are the exported Col). It also checks that a column hidden by a span of 0 comes back when its frame reaches a wider breakpoint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { resolveProps } from '../../../../packages/builder-core/src/behavior-engine/instance-props.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';

const DIR = resolve(ARTIFACTS, 'export-layout');

/** The export of a component from the live document, and what an instance of it says. */
async function exportOf(page, id) {
    const data = await page.evaluate(id => {
        const { doc } = window.midas, instance = doc.get(id), master = window.midas.componentById(instance.sourceId);
        const first = Object.fromEntries(doc.data.variables.collections.map(c => [c.id, c.modes[0]?.id]));
        return { master, nodes: doc.descendants(master.id), variables: doc.data.variables, modes: { ...first, ...master.varModes, ...instance.varModes }, props: instance.behavior.props, templateId: master.behavior.templateId };
    }, id);
    const template = TEMPLATES.get(data.templateId), name = componentNameOf(template);
    const out = generateComponent(template, data.master.behavior, data.variables, name, data.master, parent => data.nodes.filter(n => n.parentId === parent));
    assert.equal(out.problems.length, 0, `${name} exports without problems`);
    const modeProps = Object.fromEntries(Object.entries(data.master.behavior.variables).map(([prop, collection]) => [prop, data.modes[collection]]));
    return { name, files: out.files, props: { ...resolveProps(template, data.props), ...modeProps } };
}

/** The items of an instance's box as the canvas has them: the box's size and each item's place in it. */
const canvasItems = (page, id, box) => page.evaluate(({ id, box }) => {
    const { doc } = window.midas, frame = doc.children(id).find(n => n.behavior?.group === box || n.name === box);
    return { w: doc.get(id).w, items: doc.children(frame.id).filter(n => n.visible !== false).map(n => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h })) };
}, { id, box });

/** Renders the root export around `items` boxes in a window `width` wide, and measures each box against the root. */
async function renderExport(browser, width, root, items, child, hostWidth) {
    mkdirSync(DIR, { recursive: true });
    for (const part of [root, child].filter(Boolean)) {
        writeFileSync(resolve(DIR, `${part.name}.tsx`), part.files[`${part.name}.tsx`]);
        writeFileSync(resolve(DIR, `${part.name}.css`), part.files[`${part.name}.css`]);
    }
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { ${root.name} } from './${root.name}.tsx';\n${child ? `import { ${child.name} } from './${child.name}.tsx';\n` : ''}
window.renderExport = (props, items) => createRoot(document.getElementById('host')).render(<${root.name} {...props}>{items.map((item, i) => ${child
        ? `<${child.name} key={i} {...item.props}><div style={{ height: item.h }} /></${child.name}>`
        : '<div key={i} style={{ width: item.w, height: item.h, flex: "none" }} />'})}</${root.name}>);\n`);
    const out = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const page = await browser.newPage({ viewport: { width, height: 700 } });
    await page.setContent('<!doctype html><body style="margin:0"><div id="host"></div></body>');
    if (hostWidth) await page.locator('#host').evaluate((el, w) => { el.style.width = `${w}px`; }, hostWidth);
    for (const part of [root, child].filter(Boolean)) await page.addStyleTag({ content: part.files[`${part.name}.css`] });
    await page.addScriptTag({ content: out.outputFiles[0].text });
    await page.evaluate(({ props, items }) => window.renderExport(props, items), { props: root.props, items });
    await page.waitForSelector('#host > * > *');
    const got = await page.evaluate(() => {
        const rootEl = document.querySelector('#host > *'), box = rootEl.firstElementChild, r0 = rootEl.getBoundingClientRect();
        return { w: r0.width, items: [...box.children].filter(el => el.offsetParent !== null).map(el => { const r = el.getBoundingClientRect(); return { x: r.x - r0.x, y: r.y - r0.y, w: r.width, h: r.height }; }) };
    });
    await page.close();
    return got;
}

const same = (label, got, canvas, keys) => {
    assert.equal(got.items.length, canvas.items.length, `${label}: the item count`);
    got.items.forEach((item, i) => {
        for (const key of keys) assert.ok(Math.abs(item[key] - canvas.items[i][key]) <= 0.5, `${label}: item ${i} ${key} is ${item[key]} in the export and ${canvas.items[i][key]} on the canvas`);
    });
};

/** Puts the instance in a frame `width` wide that lays nothing out, and fills the frame with it. */
const frameAt = (page, id, width) => page.evaluate(({ id, width }) => {
    const { doc } = window.midas, n = doc.get(id);
    const frame = n.parentId && doc.get(n.parentId)?.name === 'host' ? doc.get(n.parentId) : window.midas.createAtCenter('frame', { name: 'host', w: width, h: 600 });
    window.midas.select([id]);
    if (n.parentId !== frame.id) { n.parentId = frame.id; }
    Object.assign(n, { x: 0, y: 0, w: width, layoutSizingH: 'fixed' });
    frame.w = width;
    doc.touch(n); doc.touch(frame); doc.refresh(); window.midas.render();
}, { id, width });

const CASES = [
    { name: 'Space', id: 'antd-space', deps: ['button'], box: 'items' },
    { name: 'Space vertical end', id: 'antd-space', deps: ['button'], box: 'items', props: { orientation: 'vertical', align: 'end' } },
    { name: 'Space Compact', id: 'antd-space-compact', deps: ['antd-space-addon', 'input', 'button'], box: 'items' },
    { name: 'Flex space between', id: 'antd-flex', deps: ['button'], box: 'items', props: { justify: 'space-between', gap: 'medium' } },
    { name: 'Flex vertical center', id: 'antd-flex', deps: ['button'], box: 'items', props: { orientation: 'vertical', align: 'center', gap: 'large' } },
];

test('the exported layout components put their items where the canvas does', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    for (const c of CASES) {
        await t.test(c.name, async () => {
            const { page } = await openImportedFile(browser, isolatedStage({ name: 'export-layout.midas', allIcons: true }));
            for (const dep of c.deps) await templateAlone(page, dep, { name: dep });
            const id = await templateAlone(page, c.id, { name: c.id });
            await page.locator('#inspector-tab-behavior').click();
            for (const [prop, value] of Object.entries(c.props ?? {})) await setProp(page, prop, value);
            await settle(page, 6);
            const root = await exportOf(page, id), canvas = await canvasItems(page, id, c.box);
            const got = await renderExport(browser, 1000, root, canvas.items, undefined, canvas.w);
            same(c.name, got, canvas, ['x', 'y']);
            await page.close();
        });
    }
    await t.test('Row and Col, at each breakpoint window', async () => {
        const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'export-layout.midas', allIcons: true }));
        for (const dep of ['antd-text', 'antd-col']) await templateAlone(page, dep, { name: dep });
        const id = await templateAlone(page, 'antd-row', { name: 'antd-row' });
        await page.locator('#inspector-tab-behavior').click();
        await page.evaluate(id => window.midas.select([id]), id);
        await page.selectOption('[data-bp="value"][data-bp-prop="gutter"]', { label: 'small' });
        for (const [prop, value] of Object.entries({ gutterMd: 'large', justifyLg: 'center' })) await setProp(page, prop, value);
        const [first, second] = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance).map(n => n.id).filter(x => window.midas.doc.get(window.midas.doc.get(x).sourceId)?.behavior?.templateId === 'antd-col'), id);
        for (const [col, props] of [[first, { span: 0, spanMd: 8 }], [second, { span: 24, spanLg: 6 }]]) {
            await page.evaluate(col => window.midas.select([col]), col);
            await page.locator('#inspector-tab-behavior').click();
            for (const [prop, value] of Object.entries(props)) await setProp(page, prop, value);
        }
        for (const width of [500, 800, 1100]) {
            await frameAt(page, id, width);
            await settle(page, 6);
            const root = await exportOf(page, id), child = await exportOf(page, first), other = await exportOf(page, second);
            const canvas = await canvasItems(page, id, 'cols');
            const shown = canvas.items.length;
            assert.equal(shown, width < 768 ? 1 : 2, `at ${width}px the span 0 column is ${width < 768 ? 'hidden' : 'back'}`);
            const got = await renderExport(browser, width, root, [{ props: child.props, h: canvas.items[0].h }, { props: other.props, h: canvas.items.at(-1).h }], child);
            same(`Row at ${width}px`, got, canvas, ['x', 'w']);
        }
        assert.deepEqual(errors, []);
    });
});
