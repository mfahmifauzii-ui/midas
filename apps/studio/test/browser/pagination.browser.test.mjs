// Pagination on the canvas and in Play: the page buttons follow pageCount (added and removed with no leftover layer), the current button follows page
// (1-based labels), the master on the Design System page shows the same buttons as an instance, and an instance set back to the master's defaults matches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp, templateAlone, frameComponent } from './parity-helpers.mjs';
import { clampPage, pageWindowOf } from '../../../../packages/builder-core/src/behavior-engine/box-window.js';

// The page buttons of a Pagination on the canvas: their labels and whether each is active, and any layer that is not a button or its own label.
const canvasPages = (page, nodeId) => page.evaluate(nodeId => {
    const inst = window.midas.doc.get(nodeId);
    const box = window.midas.doc.descendants(inst.id).find(n => n.propBind?.slot === 'pages');
    const itemMaster = window.midas.doc.data.pages.flatMap(p => p.nodes).find(m => m.component && m.behavior?.templateId === 'antd-pagination-item');
    const kids = window.midas.doc.children(box.id);
    const items = kids.filter(c => c.sourceId === itemMaster.id);
    const labels = items.map(item => window.midas.doc.descendants(item.id).find(n => typeof n.text === 'string')?.text ?? null);
    const active = items.map(item => item.behavior?.props?.active === true);
    const stray = kids.filter(c => c.sourceId !== itemMaster.id).map(c => c.name);
    const layersPerItem = items.map(item => window.midas.doc.descendants(item.id).length);
    return { labels, active, stray, layersPerItem };
}, nodeId);

// The page buttons in Play, of one instance only (Play draws the whole Design System frame around it).
const playPages = (page, nodeId) => page.evaluate(nodeId => [...document.querySelectorAll(`.play-overlay [data-node-id="${nodeId}"] .antd-pagination-item`)].map(el => ({ label: el.textContent.trim(), active: el.hasAttribute('data-active') })), nodeId);

// The expected buttons of a page list: the window of box-window.js (an ellipsis is its label), and the active slot is the clamped page.
const want = (count, page) => {
    const current = clampPage(count, page), slots = pageWindowOf(count, current);
    return { labels: slots.map(v => (v === null ? '…' : String(v))), active: slots.map(v => v === current) };
};

test('Pagination: total and page follow on the canvas and in Play, on the master and an instance alike, with no leftover layers', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination.midas' }));
    const id = await createFromPanel(page, 'antd-pagination');
    await page.evaluate(id => window.midas.select([id]), id);
    const masterId = await page.evaluate(id => window.midas.doc.get(id).sourceId, id);

    const failures = [];
    const checkCanvas = async (nodeId, expected, label) => {
        const got = await canvasPages(page, nodeId);
        if (JSON.stringify(got.labels) !== JSON.stringify(expected.labels)) failures.push(`${label}: canvas labels ${JSON.stringify(got.labels)}, want ${JSON.stringify(expected.labels)}`);
        if (JSON.stringify(got.active) !== JSON.stringify(expected.active)) failures.push(`${label}: canvas active ${JSON.stringify(got.active)}, want ${JSON.stringify(expected.active)}`);
        if (got.stray.length) failures.push(`${label}: stray layers in the page box ${JSON.stringify(got.stray)}`);
        if (got.layersPerItem.some(n => n !== 1)) failures.push(`${label}: a page button has ${JSON.stringify(got.layersPerItem)} layers, want only its label`);
    };
    const checkPlay = async (expected, label) => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
        await settle(page, 2);
        const got = await playPages(page, id);
        if (JSON.stringify(got.map(g => g.label)) !== JSON.stringify(expected.labels)) failures.push(`${label}: Play labels ${JSON.stringify(got.map(g => g.label))}, want ${JSON.stringify(expected.labels)}`);
        if (JSON.stringify(got.map(g => g.active)) !== JSON.stringify(expected.active)) failures.push(`${label}: Play active ${JSON.stringify(got.map(g => g.active))}, want ${JSON.stringify(expected.active)}`);
        await page.locator('[aria-label="Close (Esc)"]').click();
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    };

    // The demo instance and the master start with the same sample values: 50 items, 10 a page (5 pages), page 1.
    await checkCanvas(id, want(5, 1), 'instance start');
    await checkPlay(want(5, 1), 'instance start');
    await checkCanvas(masterId, want(5, 1), 'master start');

    await setProp(page, 'total', 90);
    await checkCanvas(id, want(9, 1), 'instance pageCount 9');
    await checkPlay(want(9, 1), 'instance pageCount 9');
    await setProp(page, 'total', 30);
    await checkCanvas(id, want(3, 1), 'instance pageCount 3');
    await checkPlay(want(3, 1), 'instance pageCount 3');
    await setProp(page, 'page', 2);
    await checkCanvas(id, want(3, 2), 'instance page 2');
    await checkPlay(want(3, 2), 'instance page 2');
    await setProp(page, 'page', 7);
    await checkCanvas(id, want(3, 7), 'instance page 7 past the count');

    // The master's own props are its defaults (the Behavior tab of a master has no instance props to set): an instance that is set back to them shows
    // the same buttons as the master.
    await setProp(page, 'total', 50);
    await setProp(page, 'page', 1);
    await checkCanvas(id, want(5, 1), 'instance back to the master defaults');
    await checkCanvas(masterId, want(5, 1), 'master (defaults)');
    await checkPlay(want(5, 1), 'instance back to the master defaults');

    assert.deepEqual(failures, [], 'canvas, Play and the master must agree at every step');
    assert.deepEqual(errors, [], 'console errors');
});

test('Pagination at 100 pages: the window moves with page on the canvas and in Play, and a click on a number in Play sets the page', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination-100.midas' }));
    const id = await createFromPanel(page, 'antd-pagination');
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'total', 1000);

    const failures = [];
    // The window at each page: the labels and the active slot, on the canvas (which the studio keeps) and in Play.
    const at = (labels, active) => ({ labels, active: labels.map((_, i) => i === active) });
    const windows = {
        1: at(['1', '2', '3', '4', '5', '…', '100'], 0),
        50: at(['1', '…', '49', '50', '51', '…', '100'], 3),
        100: at(['1', '…', '96', '97', '98', '99', '100'], 6),
    };
    for (const [pageNo, expected] of Object.entries(windows)) {
        await setProp(page, 'page', Number(pageNo));
        const canvas = await canvasPages(page, id);
        if (JSON.stringify(canvas.labels) !== JSON.stringify(expected.labels)) failures.push(`page ${pageNo}: canvas labels ${JSON.stringify(canvas.labels)}`);
        if (JSON.stringify(canvas.active) !== JSON.stringify(expected.active)) failures.push(`page ${pageNo}: canvas active ${JSON.stringify(canvas.active)}`);
        if (canvas.labels.length !== 7) failures.push(`page ${pageNo}: canvas has ${canvas.labels.length} buttons, want 7`);
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
        await settle(page, 2);
        const play = await playPages(page, id);
        if (JSON.stringify(play.map(p => p.label)) !== JSON.stringify(expected.labels)) failures.push(`page ${pageNo}: Play labels ${JSON.stringify(play.map(p => p.label))}`);
        if (JSON.stringify(play.map(p => p.active)) !== JSON.stringify(expected.active)) failures.push(`page ${pageNo}: Play active ${JSON.stringify(play.map(p => p.active))}`);
        // The ellipses are disabled in Play.
        const disabled = await page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`)].map(el => el.hasAttribute('disabled')), id);
        if (JSON.stringify(disabled) !== JSON.stringify(expected.labels.map(l => l === '…'))) failures.push(`page ${pageNo}: Play disabled ${JSON.stringify(disabled)}`);
        await page.locator('[aria-label="Close (Esc)"]').click();
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    }

    // At page 100 in Play: an ellipsis does nothing; the number 97 sets the page to 97 and the window follows it.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
    await settle(page, 2);
    const clickItem = index => page.evaluate(([id, index]) => document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`)[index].click(), [id, index]);
    await clickItem(1);
    if (JSON.stringify((await playPages(page, id)).map(p => p.label)) !== JSON.stringify(windows[100].labels)) failures.push('an ellipsis click changed the window');
    await clickItem(3);
    const after = await playPages(page, id);
    const want97 = at(['1', '…', '96', '97', '98', '99', '100'], 3);
    if (JSON.stringify(after.map(p => p.label)) !== JSON.stringify(want97.labels)) failures.push(`click 97: Play labels ${JSON.stringify(after.map(p => p.label))}`);
    if (JSON.stringify(after.map(p => p.active)) !== JSON.stringify(want97.active)) failures.push(`click 97: Play active ${JSON.stringify(after.map(p => p.active))}`);
    // The look follows the page: the active number has the current fill and the others none; the arrows going forward are muted on the last page and take no click.
    const looks = () => page.evaluate(id => {
        const root = document.querySelector(`.play-overlay [data-node-id="${id}"]`);
        const bg = el => getComputedStyle(el).backgroundColor;
        const items = [...root.querySelectorAll('.antd-pagination-item')];
        const icon = cls => { const el = root.querySelector(`.antd-pagination-${cls}`); return { color: getComputedStyle(el).color, pointer: getComputedStyle(el.closest('[class*="antd-pagination-btn"]')).pointerEvents }; };
        return { filled: items.map(i => bg(i) !== 'rgba(0, 0, 0, 0)'), inked: items.map(i => getComputedStyle(i.querySelector('.antd-pagination-item-label')).color === getComputedStyle(items.find(o => bg(o) !== 'rgba(0, 0, 0, 0)').querySelector('.antd-pagination-item-label')).color), first: icon('first'), prev: icon('prev'), next: icon('next'), last: icon('last') };
    }, id);
    const filledWant = want97.active;
    const l97 = await looks();
    if (JSON.stringify(l97.filled) !== JSON.stringify(filledWant)) failures.push(`click 97: the fill follows ${JSON.stringify(l97.filled)}, want ${JSON.stringify(filledWant)}`);
    if (l97.inked.filter(Boolean).length !== 1 || !l97.inked[3]) failures.push(`click 97: only the active number has the current text colour, got ${JSON.stringify(l97.inked)}`);
    const arrowStep = cls => page.evaluate(([id, cls]) => document.querySelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-btn${cls}`).click(), [id, cls]);
    await arrowStep('Last');
    const atEnd = await looks(), endLabels = (await playPages(page, id)).map(p => p.label);
    if (JSON.stringify(endLabels) !== JSON.stringify(windows[100].labels)) failures.push(`last arrow: ${JSON.stringify(endLabels)}`);
    if (atEnd.next.color !== atEnd.first.color && atEnd.next.color === l97.next.color) failures.push('on the last page the forward arrows are not muted');
    if (atEnd.next.pointer !== 'none' || atEnd.last.pointer !== 'none') failures.push('on the last page the forward arrows take clicks');
    if (atEnd.first.pointer === 'none') failures.push('on the last page the back arrows are blocked');
    await arrowStep('First');
    const atStart = await looks(), startLabels = (await playPages(page, id)).map(p => p.label);
    if (JSON.stringify(startLabels) !== JSON.stringify(windows[1].labels)) failures.push(`first arrow: ${JSON.stringify(startLabels)}`);
    if (atStart.first.pointer !== 'none' || atStart.prev.pointer !== 'none' || atStart.next.pointer === 'none') failures.push('on page 1 only the back arrows are blocked');
    await arrowStep('Next');
    await arrowStep('Next');
    const two = (await playPages(page, id)).map(p => p.active);
    if (JSON.stringify(two) !== JSON.stringify(windows[1].labels.map((_, i) => i === 2))) failures.push(`next twice: ${JSON.stringify(two)}`);
    const middle = await looks();
    if (middle.first.color === atStart.first.color || middle.prev.color === atStart.prev.color) failures.push('on page 3 the back arrows keep the muted colour');
    if (middle.first.pointer === 'none' || middle.prev.pointer === 'none') failures.push('on page 3 the back arrows are blocked');
    await page.locator('[aria-label="Close (Esc)"]').click();
    await page.waitForSelector('.play-overlay', { state: 'detached' });

    assert.deepEqual(failures, [], 'canvas and Play must agree at every window, and a Play click must move the page');
    assert.deepEqual(errors, [], 'console errors');
});

test('Pagination in Play: the quick jumper goes to a typed page on Enter and empties; the simple field goes to a typed page and shows it, between the arrows', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination-jump.midas', allIcons: true }));
    for (const dep of ['antd-pagination-item', 'antd-select-option', 'antd-select']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-pagination', { name: 'Pagination' });
    await frameComponent(page, id, { fill: '#ffffff' });
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'total', 200);
    await setProp(page, 'showQuickJumper', true);
    const failures = [];
    const root = `.play-overlay [data-node-id="${id}"]`;
    const open = async () => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`${root} .antd-pagination-item`, { state: 'attached' });
        await settle(page, 2);
    };
    const close = async () => {
        await page.mouse.move(400, 4);
        await settle(page, 2);
        await page.locator('[aria-label="Close (Esc)"]').click();
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    };
    const current = () => page.evaluate(sel => document.querySelector(`${sel} [data-window-max]`).getAttribute('data-window-page'), root);

    await open();
    await page.locator(`${root} .antd-pagination-jumpField`).click();
    await page.keyboard.type('12');
    const typed = await page.locator(`${root} .antd-pagination-jumpField`).textContent();
    if (typed.trim() !== '12') failures.push(`the jumper shows ${JSON.stringify(typed)} while typed`);
    await page.keyboard.press('Enter');
    if (await current() !== '12') failures.push(`Enter in the jumper went to page ${await current()}, want 12`);
    if ((await page.locator(`${root} .antd-pagination-jumpField`).textContent()).trim() !== '') failures.push('the jumper does not empty after Enter');
    const active = await page.evaluate(sel => document.querySelector(`${sel} .antd-pagination-item[data-active]`)?.textContent.trim(), root);
    if (active !== '12') failures.push(`the active number is ${active}, want 12`);
    await page.keyboard.type('99');
    await page.keyboard.press('Enter');
    if (await current() !== '20') failures.push(`a page past the count went to ${await current()}, want 20`);
    await page.screenshot({ path: `${ARTIFACTS}/pagination-jumper-play.png` });
    await close();

    await setProp(page, 'showQuickJumper', false);
    await setProp(page, 'page', 3);
    await setProp(page, 'simple', true);
    await open();
    const shown = () => page.evaluate(sel => ({ value: document.querySelector(`${sel} .antd-pagination-simpleField`).textContent.trim(), total: document.querySelector(`${sel} .antd-pagination-simpleTotal`).textContent.trim(), pages: getComputedStyle(document.querySelector(`${sel} .antd-pagination-pagesBox`)).display }), root);
    const s0 = await shown();
    if (s0.value !== '3' || s0.total !== '20' || s0.pages !== 'none') failures.push(`simple at rest: ${JSON.stringify(s0)}`);
    await page.locator(`${root} .antd-pagination-simpleField`).click();
    await page.keyboard.press('Backspace');
    await page.keyboard.type('7');
    await page.keyboard.press('Enter');
    const s1 = await shown();
    if (await current() !== '7' || s1.value !== '7') failures.push(`simple after typing 7: page ${await current()}, ${JSON.stringify(s1)}`);
    await page.locator(`${root} .antd-pagination-btnNext`).click();
    const s2 = await shown();
    if (s2.value !== '8') failures.push(`the next arrow leaves the simple field at ${s2.value}, want 8`);
    await page.screenshot({ path: `${ARTIFACTS}/pagination-simple-play.png` });
    await close();

    assert.deepEqual(failures, [], 'the typed page must move the list');
    assert.deepEqual(errors, [], 'console errors');
});

test('Pagination in Play: a page size picked in the size changer sets the page count and the total text; disabled takes no click; Hide on single page hides one page', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination-sizes.midas', allIcons: true }), { viewport: { width: 1800, height: 900 } });
    for (const dep of ['antd-pagination-item', 'antd-select-option', 'antd-select']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-pagination', { name: 'Pagination' });
    await frameComponent(page, id, { fill: '#ffffff' });
    await page.evaluate(id => { window.midas.doc.get(`parity-frame-${id}`).w = 1400; window.midas.doc.get(`parity-frame-${id}`).h = 400; window.midas.render(); }, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'total', 100);
    await setProp(page, 'page', 3);
    await setProp(page, 'showTotal', true);
    await setProp(page, 'totalFormat', '{start}-{end} of {total} items');
    await setProp(page, 'showSizeChanger', true);
    const failures = [];
    // The canvas: the Select holds the four sizes, 10 / page chosen, and the total text says the range of page 3.
    const canvas = await page.evaluate(id => {
        const doc = window.midas.doc, all = doc.descendants(id);
        const sel = all.find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-select');
        const options = doc.descendants(sel.id).filter(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-select-option');
        return { labels: options.map(o => o.behavior?.props?.label), active: options.map(o => o.behavior?.props?.active === true), trigger: doc.descendants(sel.id).find(n => n.name === 'triggerText')?.text, total: all.find(n => n.name === 'totalText')?.text };
    }, id);
    if (JSON.stringify(canvas.labels) !== JSON.stringify(['10 / page', '20 / page', '50 / page', '100 / page']) || JSON.stringify(canvas.active) !== JSON.stringify([true, false, false, false]) || canvas.trigger !== '10 / page') failures.push(`canvas sizes: ${JSON.stringify(canvas)}`);
    if (canvas.total !== '21-30 of 100 items') failures.push(`canvas total text: ${canvas.total}`);
    await setProp(page, 'pageSize', 20);
    const twenty = await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.name === 'triggerText')?.text, id);
    if (twenty !== '20 / page') failures.push(`pageSize 20 chooses ${twenty}`);
    await setProp(page, 'pageSize', 10);

    const root = `.play-overlay [data-node-id="${id}"]`;
    const open = async () => { await page.evaluate(id => window.midas.select([id]), id); await page.locator('#play').click(); await page.waitForSelector(`${root} .antd-pagination-item`, { state: 'attached' }); await settle(page, 2); };
    const close = async () => { await page.mouse.move(400, 4); await settle(page, 2); await page.locator('[aria-label="Close (Esc)"]').click(); await page.waitForSelector('.play-overlay', { state: 'detached' }); };
    const state = () => page.evaluate(sel => ({ page: document.querySelector(`${sel} [data-window-max]`).getAttribute('data-window-page'), labels: [...document.querySelectorAll(`${sel} .antd-pagination-item`)].map(el => el.textContent.trim()), total: document.querySelector(`${sel} .antd-pagination-totalText`)?.textContent, trigger: document.querySelector(`${sel} .antd-select-triggerText`)?.textContent }), root);
    await open();
    const s0 = await state();
    if (s0.page !== '3' || s0.total !== '21-30 of 100 items' || s0.labels.join(' ') !== '1 2 3 4 5 … 10') failures.push(`Play at rest: ${JSON.stringify(s0)}`);
    // Pick 50 / page: 2 pages, page 3 held at 2, the range follows.
    await page.locator(`${root} .antd-select-trigger`).click();
    await settle(page, 4);
    await page.locator(`${root} .antd-select-option`, { hasText: '50 / page' }).click();
    await settle(page, 4);
    const s1 = await state();
    if (s1.page !== '2' || s1.labels.join(' ') !== '1 2' || s1.total !== '51-100 of 100 items' || s1.trigger !== '50 / page') failures.push(`after 50 / page: ${JSON.stringify(s1)}`);
    // Back to 10 / page: ten pages again, the list grows back.
    await page.locator(`${root} .antd-select-trigger`).click();
    await settle(page, 4);
    await page.locator(`${root} .antd-select-option`, { hasText: '10 / page' }).click();
    await settle(page, 4);
    const s2 = await state();
    if (s2.labels.join(' ') !== '1 2 3 4 5 … 10' || s2.total !== '11-20 of 100 items') failures.push(`after 10 / page: ${JSON.stringify(s2)}`);
    await page.locator(`${root} .antd-pagination-item`, { hasText: /^3$/ }).click();
    if ((await state()).page !== '3') failures.push('a number click after a new page size does not move the page');
    await page.screenshot({ path: `${ARTIFACTS}/pagination-sizes-play.png` });
    await close();

    // Disabled: neither an arrow nor a number moves the page.
    await setProp(page, 'disabled', true);
    await open();
    await page.locator(`${root} .antd-pagination-btnNext`).click({ force: true });
    await page.locator(`${root} .antd-pagination-item`, { hasText: /^5$/ }).click({ force: true });
    if ((await state()).page !== '3') failures.push(`a disabled Pagination moved to ${(await state()).page}`);
    await close();
    await setProp(page, 'disabled', false);

    // Hide on single page: the canvas keeps the bar, Play draws none while there is one page.
    await setProp(page, 'hideOnSinglePage', true);
    await setProp(page, 'total', 8);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector(`${root}`, { state: 'attached' });
    await settle(page, 2);
    const shown = await page.evaluate(sel => getComputedStyle(document.querySelector(sel)).display, root);
    if (shown !== 'none') failures.push(`one page with Hide on single page is drawn (${shown})`);
    await close();
    const kept = await page.evaluate(id => window.midas.doc.get(id).visible !== false, id);
    if (!kept) failures.push('the canvas lost the bar');

    assert.deepEqual(failures, [], 'Play follows the page size, the disabled state and a single page');
    assert.deepEqual(errors, [], 'console errors');
});
