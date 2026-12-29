import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, setProp } from './parity-helpers.mjs';

test('Tree extras in Play: a directory has folder and file glyphs and a solid selected row, blockNode off fills the title only, a dragged row moves with its children', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'tree-extras.midas', allIcons: true }));
    for (const dep of ['checkbox', 'antd-tree-node']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-tree');
    const rows = await page.evaluate(id => { const doc = window.midas.doc, box = doc.descendants(id).find(n => n.name === 'itemsBox'); return doc.children(box.id).map(n => n.id); }, id);
    const set = async (node, props) => { for (const [name, value] of Object.entries(props)) { await page.evaluate(id => window.midas.select([id]), node); await setProp(page, name, value); } };
    await set(rows[0], { label: 'Root', hasChildren: true });
    await set(rows[1], { label: 'Child', level: 'l2' });
    await set(rows[2], { label: 'Second' });
    await set(id, { directory: true, draggable: true, showLine: true });
    await settle(page, 6);
    await frameComponent(page, id, { fill: '#ffffff', room: 100 });

    const play = async () => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"]`);
        await settle(page, 6);
    };
    const close = async () => { await page.mouse.move(400, 4); await settle(page, 4); await page.locator('button[aria-label="Close (Esc)"]').click(); await settle(page, 4); };
    const row = i => `.play-overlay [data-node-id="${rows[i]}"]`;
    const style = (selector, prop) => page.locator(selector).first().evaluate((el, prop) => getComputedStyle(el)[prop], prop);
    const order = () => page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-tree-node`)].map(el => el.textContent.trim()), id);

    await play();
    assert.equal(await page.locator(`${row(0)} .antd-tree-node-dirIcon svg`).count(), 1, 'a folder glyph');
    assert.notEqual(await page.locator(`${row(0)} .antd-tree-node-dirIcon`).innerHTML(), await page.locator(`${row(2)} .antd-tree-node-dirIcon`).innerHTML(), 'a file differs from a folder');
    assert.equal(await style(`${row(0)}`, 'backgroundColor') !== await style(`${row(2)}`, 'backgroundColor'), true, 'the selected row is filled');
    assert.equal((await page.locator(`${row(1)} .antd-tree-node-guide`).boundingBox()).width, 16, 'one ancestor line at l2');
    assert.deepEqual(await order(), ['Root', 'Child', 'Second', 'Node']);
    await page.locator(row(2)).dragTo(page.locator(row(0)));
    await settle(page, 4);
    assert.deepEqual(await order(), ['Second', 'Root', 'Child', 'Node']);
    await page.locator(row(0)).dragTo(page.locator(`.play-overlay [data-node-id="${rows[3]}"]`));
    await settle(page, 4);
    assert.deepEqual(await order(), ['Second', 'Node', 'Root', 'Child'], 'a row takes its children with it');
    await page.screenshot({ path: `${ARTIFACTS}/tree-extras-play.png` });
    await close();

    await set(id, { directory: false, blockNode: false });
    await settle(page, 6);
    await play();
    const clear = 'rgba(0, 0, 0, 0)';
    assert.equal(await style(row(0), 'backgroundColor'), clear, 'the row is not filled');
    assert.notEqual(await style(`${row(0)} .antd-tree-node-titleBox`, 'backgroundColor'), clear, 'its title is');
    assert.deepEqual(errors, []);
});
