// What a user does in Play with the components that pick, type, fold or draw: each one is built alone (its dependencies first), framed, and used with real
// clicks and keys. Read from the Play DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

/** A test on a fresh file: `deps` are built first, then `templateId`, whose instance `run` gets. */
function inStudio(title, templateId, deps, run) {
    test(title, async t => {
        const stop = await ensureDevServers();
        t.after(stop);
        mkdirSync(ARTIFACTS, { recursive: true });
        const browser = await launchBrowser();
        t.after(() => browser.close());
        const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `play-${templateId}.midas`, allIcons: true }));
        for (const [dep, name] of deps) await templateAlone(page, dep, { name });
        const id = await templateAlone(page, templateId);
        await settle(page, 4);
        await run(page, id);
        assert.deepEqual(errors, [], 'console errors');
    });
}

/** The instances directly or deeply under an instance whose master has the template. */
const partsOf = (page, id, templateId) => page.evaluate(([id, templateId]) => {
    const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
    return doc.descendants(id).filter(n => n.isInstance && all.find(m => m.id === n.sourceId)?.behavior?.templateId === templateId).map(n => n.id);
}, [id, templateId]);

async function setOn(page, nodeId, name, value) {
    await page.evaluate(id => window.midas.select([id]), nodeId);
    await setProp(page, name, value);
}

async function play(page, id, shot, { room = 0 } = {}) {
    await frameComponent(page, id, { fill: '#ffffff', room });
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(root, { state: 'attached' });
    await settle(page, 6);
    await page.screenshot({ path: resolve(ARTIFACTS, `play-${shot}.png`) });
    return page.locator(root);
}

/** Whether the box ends up closed: a popup eases out, so it stays drawn for a moment. */
const closes = box => box.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);

/** The text of every item of `selector` that is drawn. */
const shownTexts = locator => locator.evaluateAll(els => els.filter(e => e.getClientRects().length).map(e => e.textContent.trim()));

inStudio('Autocomplete: typing opens and filters the list, a pick writes the label, Escape closes', 'antd-autocomplete', [['antd-select-option', 'Select Option']], async (page, id) => {
    const options = await partsOf(page, id, 'antd-select-option');
    for (const [i, label] of ['Apple', 'Banana', 'Apricot'].entries()) await setOn(page, options[i], 'label', label);
    const root = await play(page, id, 'autocomplete');
    const box = root.locator('[data-popup-input]');
    const items = () => shownTexts(box.locator(':scope > *'));
    const input = root.locator('input');
    assert.equal(await box.isVisible(), false, 'closed at first');
    await input.click();
    await input.pressSequentially('ap');
    await settle(page, 4);
    assert.deepEqual(await items(), ['Apple', 'Apricot']);
    await box.locator(':scope > *').filter({ hasText: 'Apricot' }).click();
    await settle(page, 4);
    assert.equal(await input.inputValue(), 'Apricot');
    assert.equal(await closes(box), true, 'a pick closes the list');
    await input.fill('ban');
    assert.equal(await box.isVisible(), true);
    await page.keyboard.press('Escape');
    await settle(page, 4);
    assert.equal(await closes(box), true, 'Escape closes the list');
    assert.equal(await page.locator('.play-overlay').count(), 1, 'Play stays open');
});

inStudio('Select multiple: several options stay active with a chip for each, the list stays open', 'antd-select', [['antd-tag', 'Tag'], ['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'mode', 'multiple');
    const options = await partsOf(page, id, 'antd-select-option');
    assert.ok(options.length >= 2, `options: ${options.length}`);
    await setOn(page, options[0], 'label', 'One');
    await setOn(page, options[1], 'label', 'Two');
    const root = await play(page, id, 'select');
    const box = root.locator('[data-popup]');
    const text = root.locator('[data-mirror-to]');
    await root.locator('[data-press="toggle"]').first().click();
    const item = n => box.locator(':scope > [data-toggle]').nth(n);
    const chips = () => shownTexts(root.locator('[data-chips-of] > *'));
    await item(0).click();
    await item(1).click();
    await settle(page, 4);
    assert.deepEqual(await chips(), ['One', 'Two']);
    assert.equal(await box.isVisible(), true, 'a pick leaves the list open');
    await item(0).click();
    assert.deepEqual(await chips(), ['Two']);
    // A chip's close takes its option out of the choice.
    await root.locator('[data-chips-of] [data-press="dismiss"]').nth(1).click();
    await settle(page, 4);
    assert.deepEqual(await chips(), []);
    assert.equal(await text.textContent(), 'Select');
    assert.equal(await text.isVisible(), true);
});

inStudio('Select search: typing keeps the matching options, none left says so, Enter picks', 'antd-select', [['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'showSearch', true);
    const options = await partsOf(page, id, 'antd-select-option');
    await setOn(page, options[0], 'label', 'One');
    await setOn(page, options[1], 'label', 'Two');
    const root = await play(page, id, 'select-search');
    const box = root.locator('[data-popup]');
    const items = () => shownTexts(box.locator(':scope > *'));
    await root.locator('[data-press="toggle"]').first().click();
    const field = root.locator('[data-popup-query]');
    await field.waitFor();
    await field.pressSequentially('tw');
    assert.deepEqual(await items(), ['Two']);
    await field.fill('zz');
    await settle(page, 2);
    assert.deepEqual(await items(), ['Not Found']);
    await field.fill('two');
    await field.press('Enter');
    assert.ok(await closes(box), 'Enter picks and closes');
    assert.equal(await root.locator('[data-mirror-to]').textContent(), 'Two');
    assert.equal(await field.isVisible(), false);
});

inStudio('Select tags: Enter makes a chip of typed text, closing it takes the tag away', 'antd-select', [['antd-tag', 'Tag'], ['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'mode', 'tags');
    const root = await play(page, id, 'select-tags');
    const box = root.locator('[data-popup]');
    const chips = () => shownTexts(root.locator('[data-chips-of] > *'));
    await root.locator('[data-press="toggle"]').first().click();
    const field = root.locator('[data-popup-query]');
    await field.pressSequentially('New');
    await field.press('Enter');
    await settle(page, 4);
    assert.deepEqual(await chips(), ['New']);
    assert.equal(await field.inputValue(), '');
    assert.equal((await shownTexts(box.locator(':scope > *'))).at(-1), 'New');
    await root.locator('[data-chips-of] [data-press="dismiss"]:visible').first().click();
    await settle(page, 4);
    assert.deepEqual(await chips(), []);
});

inStudio('Select tag limits: a separator makes a tag at once, chips past maxTagCount hide behind a count', 'antd-select', [['antd-tag', 'Tag'], ['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'mode', 'tags');
    await setOn(page, id, 'tokenSeparators', ',');
    await setOn(page, id, 'maxTagCount', 1);
    await setOn(page, id, 'maxTagTextLength', 3);
    const root = await play(page, id, 'select-tag-limits');
    const chips = () => shownTexts(root.locator('[data-chips-of] > *'));
    await root.locator('[data-press="toggle"]').first().click();
    const field = root.locator('[data-popup-query]');
    await field.pressSequentially('Alpha,Beta,');
    await settle(page, 4);
    await settle(page, 4);
    assert.deepEqual(await chips(), ['Alp...', '+ 1 ...']);
    assert.equal(await field.inputValue(), '');
    await root.locator('[data-chips-of] [data-press="dismiss"]:visible').first().click();
    await settle(page, 4);
    assert.deepEqual(await chips(), ['Bet...']);
});

inStudio('Select groups: a heading is not chosen, and a search keeps it only over a match', 'antd-select', [['antd-tag', 'Tag'], ['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'showSearch', true);
    const [group, option] = await page.evaluate(id => {
        const doc = window.midas.doc, box = doc.descendants(id).find(c => c.name === 'optionsBox');
        return doc.children(box.id).map(c => c.id);
    }, id);
    await setOn(page, group, 'label', 'Asia');
    await setOn(page, group, 'heading', true);
    await setOn(page, option, 'label', 'Tokyo');
    const root = await play(page, id, 'select-groups');
    const options = () => shownTexts(root.locator('[data-popup] > *'));
    await root.locator('[data-press="toggle"]').first().click();
    const box = root.locator('[data-popup]');
    await box.locator('[data-heading]').click();
    await settle(page, 4);
    assert.equal(await box.locator('[data-heading][data-active]').count(), 0);
    assert.deepEqual(await options(), ['Asia', 'Tokyo']);
    // antd v6's grouped option: an option under a heading is indented twice the padding at its start, not at its end.
    const tokyo = box.locator('[data-grouped]');
    assert.equal(await tokyo.count(), 1);
    const pad = await tokyo.evaluate(n => { const s = getComputedStyle(n); return [parseFloat(s.paddingInlineStart), parseFloat(s.paddingInlineEnd)]; });
    assert.deepEqual(pad, [24, 12]);
    await root.locator('[data-popup-query]').pressSequentially('zzz');
    await settle(page, 4);
    assert.ok(!(await options()).includes('Asia'));
});

inStudio('Select Backspace and cap: the empty field takes the last chip off; a preset choice already counts for maxCount', 'antd-select', [['antd-tag', 'Tag'], ['antd-select-option', 'Select Option']], async (page, id) => {
    await setOn(page, id, 'mode', 'multiple');
    await setOn(page, id, 'showSearch', true);
    await setOn(page, id, 'maxCount', 1);
    const first = await page.evaluate(id => {
        const doc = window.midas.doc, box = doc.descendants(id).find(c => c.name === 'optionsBox');
        return doc.children(box.id)[0].id;
    }, id);
    await setOn(page, first, 'active', true);
    const root = await play(page, id, 'select-backspace');
    const chips = () => shownTexts(root.locator('[data-chips-of] > *'));
    await root.locator('[data-press="toggle"]').first().click();
    const box = root.locator('[data-popup]');
    await settle(page, 4);
    assert.equal(await box.locator('> *').nth(1).getAttribute('aria-disabled'), 'true');
    assert.equal((await chips()).length, 1);
    await root.locator('[data-popup-query]').press('Backspace');
    await settle(page, 4);
    assert.deepEqual(await chips(), []);
});

inStudio('Cascader: a choice opens the next column and a leaf closes the list with the path', 'antd-cascader', [['antd-cascader-option', 'Cascader Option']], async (page, id) => {
    const options = await partsOf(page, id, 'antd-cascader-option');
    assert.equal(options.length, 3);
    for (const [i, [label, level]] of [['Asia', 1], ['Japan', 2], ['Europe', 1]].entries()) {
        await setOn(page, options[i], 'label', label);
        await setOn(page, options[i], 'level', level);
    }
    const root = await play(page, id, 'cascader');
    const box = root.locator('[data-cascade]');
    const items = () => shownTexts(box.locator('[data-list-column] > [data-level]'));
    const item = label => box.locator('[data-list-column] > [data-level]').filter({ hasText: label });
    await root.locator('[data-press="toggle"]').first().click();
    await settle(page, 4);
    assert.deepEqual(await items(), ['Asia', 'Europe']);
    await item('Asia').click();
    await settle(page, 4);
    assert.deepEqual(await items(), ['Asia', 'Europe', 'Japan'], 'Japan in the next column');
    const [a, j] = [await item('Asia').boundingBox(), await item('Japan').boundingBox()];
    assert.ok(j.x >= a.x + a.width - 1, `level 2 is in the next column (${j.x} vs ${a.x + a.width})`);
    assert.equal(await box.isVisible(), true, 'a parent keeps the list open');
    // antd v6's expand icon: Asia and Japan have children, China has none.
    assert.equal(await item('Asia').evaluate(n => n.hasAttribute('data-expandable')), true);
    assert.equal(await item('Asia').locator('.antd-cascader-option-expandIcon').count(), 1);
    // antd v6's menus: a column per level, each its own scroll box of the column height, a colorSplit line before every column after the first; a level with nothing shown has none.
    const cols = await box.locator(':scope > [data-list-column]').evaluateAll(els => els.map(n => { const s = getComputedStyle(n); return { shown: s.display !== 'none', overflow: s.overflowY, h: n.offsetHeight, line: parseFloat(s.borderInlineStartWidth), minW: parseFloat(s.minWidth) }; }));
    assert.deepEqual(cols.map(c => c.shown), [true, true, false], 'the third level has nothing open');
    assert.ok(cols.slice(0, 2).every(c => c.overflow === 'auto' && c.h === cols[0].h && c.h > 0 && c.minW > 0), `each column scrolls on its own (${JSON.stringify(cols)})`);
    assert.deepEqual(cols.slice(0, 2).map(c => c.line > 0), [false, true]);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-cascader-columns.png') });
    await item('Japan').click();
    await settle(page, 4);
    assert.equal(await closes(box), true, 'a leaf closes the list');
    assert.equal(await root.locator('[data-mirror-to]').textContent(), 'Asia / Japan');
});

inStudio('Cascader showSearch: typing lists the matching paths in one column, picking one chooses the whole path', 'antd-cascader', [['antd-cascader-option', 'Cascader Option']], async (page, id) => {
    await setOn(page, id, 'showSearch', true);
    const options = await partsOf(page, id, 'antd-cascader-option');
    for (const [i, [label, level]] of [['Asia', 1], ['Japan', 2], ['Europe', 1]].entries()) {
        await setOn(page, options[i], 'label', label);
        await setOn(page, options[i], 'level', level);
    }
    const root = await play(page, id, 'cascader-search');
    const box = root.locator('[data-cascade]');
    // The found items and the not-found line: the columns step aside for a search's one column.
    const items = () => shownTexts(box.locator('[data-level], [data-popup-empty]'));
    await root.locator('[data-press="toggle"]').first().click();
    const field = root.locator('[data-popup-query]');
    await field.waitFor();
    await field.pressSequentially('jap');
    await settle(page, 2);
    assert.deepEqual(await items(), ['Asia / Japan']);
    await field.fill('zz');
    await settle(page, 2);
    assert.deepEqual(await items(), ['Not Found']);
    await field.fill('jap');
    await field.press('Enter');
    assert.ok(await closes(box), 'a picked path closes the list');
    assert.equal(await root.locator('[data-mirror-to]').textContent(), 'Asia / Japan');
});

inStudio('Cascader multiple: a parent checkbox checks its children and follows them, the chips show what is checked, a chip closes its option, the list stays open', 'antd-cascader', [['checkbox', 'Checkbox'], ['antd-tag', 'Tag'], ['antd-cascader-option', 'Cascader Option']], async (page, id) => {
    await setOn(page, id, 'multiple', true);
    const options = await partsOf(page, id, 'antd-cascader-option');
    for (const [i, [label, level]] of [['Asia', 1], ['Japan', 2], ['Europe', 1]].entries()) {
        await setOn(page, options[i], 'label', label);
        await setOn(page, options[i], 'level', level);
    }
    const root = await play(page, id, 'cascader-multiple');
    const box = root.locator('[data-cascade]');
    const item = label => box.locator('[data-list-column] > [data-level]').filter({ hasText: label });
    const check = label => item(label).locator('[data-toggle]').first();
    const on = async label => check(label).evaluate(b => (b.hasAttribute('data-indeterminate') ? 'mixed' : b.hasAttribute('data-checked') ? 'on' : 'off'));
    const chips = () => shownTexts(root.locator('[data-chips-of] > *'));
    await root.locator('[data-press="toggle"]').first().click();
    await settle(page, 4);
    assert.deepEqual(await chips(), []);
    await check('Asia').click();
    await settle(page, 4);
    await item('Asia').locator('.antd-cascader-option-label').click();
    await settle(page, 4);
    assert.equal(await on('Japan'), 'on', 'the parent checked its child');
    assert.deepEqual(await chips(), ['Asia'], 'the checked parent stands for its children (SHOW_PARENT)');
    assert.equal(await root.locator('[data-mirror-to]').isVisible(), false, 'the chips stand where the text did');
    await check('Europe').click();
    await settle(page, 4);
    assert.deepEqual(await chips(), ['Asia', 'Europe']);
    await root.locator('[data-chips-of] > *').filter({ hasText: 'Asia' }).locator('[data-press="dismiss"]').click();
    await settle(page, 4);
    assert.equal(await on('Asia'), 'off', 'a chip closes its option');
    assert.equal(await on('Japan'), 'off', 'and what is under it');
    assert.deepEqual(await chips(), ['Europe']);
    assert.equal(await box.isVisible(), true, 'the list stays open');
});

inStudio('Cascader showCheckedStrategy child: the chips are the checked leaves', 'antd-cascader', [['checkbox', 'Checkbox'], ['antd-tag', 'Tag'], ['antd-cascader-option', 'Cascader Option']], async (page, id) => {
    await setOn(page, id, 'multiple', true);
    await setOn(page, id, 'showCheckedStrategy', 'child');
    const options = await partsOf(page, id, 'antd-cascader-option');
    for (const [i, [label, level]] of [['Asia', 1], ['Japan', 2], ['China', 2]].entries()) {
        await setOn(page, options[i], 'label', label);
        await setOn(page, options[i], 'level', level);
    }
    const root = await play(page, id, 'cascader-child');
    const box = root.locator('[data-cascade]');
    await root.locator('[data-press="toggle"]').first().click();
    await settle(page, 4);
    await box.locator('[data-list-column] > [data-level]').filter({ hasText: 'Asia' }).locator('[data-toggle]').first().click();
    await settle(page, 4);
    assert.deepEqual(await shownTexts(root.locator('[data-chips-of] > *')), ['Japan', 'China']);
});

inStudio('Tree: a chevron folds the rows under its node and unfolds them', 'antd-tree', [['checkbox', 'Checkbox'], ['antd-tree-node', 'Tree Node']], async (page, id) => {
    const nodes = await partsOf(page, id, 'antd-tree-node');
    assert.equal(nodes.length, 4);
    for (const [i, label] of ['Root', 'Child', 'Grandchild', 'Sibling'].entries()) await setOn(page, nodes[i], 'label', label);
    await setOn(page, nodes[0], 'hasChildren', true);
    await setOn(page, nodes[1], 'hasChildren', true);
    await setOn(page, nodes[1], 'level', 'l2');
    await setOn(page, nodes[2], 'level', 'l3');
    const root = await play(page, id, 'tree');
    const rows = root.locator('[data-fold-level]');
    const shown = () => shownTexts(rows);
    const chevron = n => rows.nth(n).locator('[data-press-attr="data-collapsed"]');
    assert.deepEqual(await shown(), ['Root', 'Child', 'Grandchild', 'Sibling']);
    await chevron(1).click();
    await settle(page, 4);
    assert.deepEqual(await shown(), ['Root', 'Child', 'Sibling']);
    await chevron(0).click();
    await settle(page, 4);
    assert.deepEqual(await shown(), ['Root', 'Sibling']);
    await chevron(0).click();
    await settle(page, 4);
    assert.deepEqual(await shown(), ['Root', 'Child', 'Sibling'], 'the inner fold is remembered');
});

inStudio('Tree checkable: a parent checkbox checks the nodes under it, and follows its children (mixed while some are)', 'antd-tree', [['checkbox', 'Checkbox'], ['antd-tree-node', 'Tree Node']], async (page, id) => {
    await setOn(page, id, 'checkable', true);
    const nodes = await partsOf(page, id, 'antd-tree-node');
    await setOn(page, nodes[0], 'hasChildren', true);
    await setOn(page, nodes[1], 'level', 'l2');
    await setOn(page, nodes[2], 'level', 'l2');
    const root = await play(page, id, 'tree');
    const rows = root.locator('[data-fold-level]');
    const box = n => rows.nth(n).locator('[data-toggle]').first();
    const states = async () => { const out = []; for (let i = 0; i < 4; i++) out.push(await box(i).evaluate(b => (b.hasAttribute('data-indeterminate') ? 'mixed' : b.hasAttribute('data-checked') ? 'on' : 'off'))); return out; };
    await box(0).click();
    await settle(page, 4);
    assert.deepEqual(await states(), ['on', 'on', 'on', 'off']);
    await box(1).click();
    await settle(page, 4);
    assert.deepEqual(await states(), ['mixed', 'off', 'on', 'off']);
    await box(1).click();
    await settle(page, 4);
    assert.deepEqual(await states(), ['on', 'on', 'on', 'off']);
});

inStudio('InputNumber spinner: buttons step inside min and max, a typed number is committed on blur', 'inputnumber', [], async (page, id) => {
    await setOn(page, id, 'mode', 'spinner');
    await setOn(page, id, 'min', 0);
    await setOn(page, id, 'max', 3);
    await setOn(page, id, 'value', '1');
    const root = await play(page, id, 'spinner');
    const input = root.locator('input');
    const minus = root.locator('.inputnumber-minusBox'), plus = root.locator('.inputnumber-plusBox');
    assert.equal(await minus.count() + await plus.count(), 2);
    assert.equal(await input.inputValue(), '1');
    for (let i = 0; i < 4; i++) await plus.click({ force: true });
    assert.equal(await input.inputValue(), '3');
    for (let i = 0; i < 5; i++) await minus.click({ force: true });
    assert.equal(await input.inputValue(), '0');
    await input.fill('99');
    await input.blur();
    await settle(page, 4);
    assert.equal(await input.inputValue(), '3');
});

inStudio('Date Picker: days outside Min and Max cannot be picked', 'antd-date-picker', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-calendar', 'Calendar']], async (page, id) => {
    const [calendar] = await partsOf(page, id, 'antd-calendar');
    assert.ok(calendar, 'the popup holds a Calendar');
    const month = await page.evaluate(id => window.midas.doc.get(id).behavior.props, calendar);
    const value = month?.value || new Date().toISOString().slice(0, 10);
    const ym = value.slice(0, 7);
    await setOn(page, id, 'minDate', `${ym}-10`);
    await setOn(page, id, 'maxDate', `${ym}-20`);
    const root = await play(page, id, 'date-picker');
    const trigger = root.locator('[data-press="toggle"]').first();
    const day = d => root.locator(`[data-cal-cell][data-value="${ym}-${d}"]`);
    await trigger.click();
    await settle(page, 4);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-date-picker-open.png') });
    const written = () => trigger.textContent();
    const before = await written();
    assert.equal(await day('05').getAttribute('aria-disabled'), 'true', 'a day before Min is disabled');
    assert.equal(await day('15').getAttribute('aria-disabled'), null, 'a day inside the range is not');
    await day('05').click({ force: true });
    await settle(page, 4);
    assert.equal(await written(), before, 'a day before Min writes nothing');
    await day('15').click();
    await settle(page, 4);
    assert.match(await written(), /-15/, 'a day inside the range is written');
});

inStudio('Time Picker use12Hours (antd): the hours are 12, 01 to 11, an AM | PM column follows, and a pick writes hh:mm:ss AM', 'antd-time-picker', [['button', 'Button'], ['antd-link', 'Link'], ['antd-time-option', 'Time Option'], ['antd-time-panel', 'Time Panel']], async (page, id) => {
    await setOn(page, id, 'use12Hours', true);
    const root = await play(page, id, 'time-picker-12', { room: 200 });
    const trigger = root.locator('[data-press="toggle"]').first();
    await trigger.click();
    await settle(page, 4);
    const column = cls => root.locator(`.antd-time-panel-${cls} > [data-time-option]`);
    assert.equal(await column('hoursBox').count(), 12);
    assert.deepEqual((await column('hoursBox').allTextContents()).slice(0, 3), ['12', '01', '02']);
    assert.deepEqual(await column('meridiemBox').allTextContents(), ['AM', 'PM']);
    await column('hoursBox').nth(3).click();
    await column('minutesBox').nth(15).click();
    await column('secondsBox').nth(0).click();
    await column('meridiemBox').nth(1).click();
    await settle(page, 4);
    assert.equal((await trigger.textContent()).trim(), '03:15:00 PM');
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-time-picker-12.png') });
    // antd v6's footer: Now is a link at the start, OK a small primary Button at the end.
    const actions = root.locator('.antd-time-panel-actionsBox > *');
    assert.equal(await actions.count(), 2);
    assert.equal(await actions.first().evaluate(n => n.tagName), 'A');
    await actions.first().click();
    await settle(page, 4);
    assert.match((await trigger.textContent()).trim(), /^\d\d:\d\d:\d\d (AM|PM)$/, 'Now writes the current time');
    await actions.last().click();
    await settle(page, 4);
    assert.equal(await root.evaluate(n => n.hasAttribute('data-open')), false, 'OK closes the popup');
});

inStudio('Date Picker presets (antd): a preset left of the calendar writes its date, or its range, and closes the popup', 'antd-date-picker', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-calendar', 'Calendar'], ['antd-picker-preset', 'Picker Preset'], ['antd-picker-presets', 'Picker Presets']], async (page, id) => {
    await page.evaluate(id => {
        const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
        const box = doc.descendants(id).find(n => n.behavior?.group === 'popupBox' || n.propBind?.slot === 'popupContent');
        window.midas.instantiate(all.find(n => n.component && n.behavior?.templateId === 'antd-picker-presets').id, null, box);
    }, id);
    await settle(page, 4);
    // Put in last, the presets still stand first (antd's left column): the slot's `leading`.
    assert.equal(await page.evaluate(id => {
        const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes), box = doc.descendants(id).find(n => n.behavior?.group === 'popupBox' || n.propBind?.slot === 'popupContent');
        const first = doc.children(box.id)[0];
        return all.find(n => n.id === first?.sourceId)?.behavior?.templateId;
    }, id), 'antd-picker-presets');
    const root = await play(page, id, 'date-picker-presets');
    const trigger = root.locator('[data-press="toggle"]').first();
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = new Date(), weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
    const presets = root.locator('[data-date-preset]');
    await trigger.click();
    await settle(page, 4);
    assert.deepEqual(await presets.allTextContents(), ['Today', 'Yesterday', 'Last 7 days']);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-date-picker-presets.png') });
    await presets.filter({ hasText: 'Today' }).click();
    await settle(page, 4);
    assert.equal((await trigger.textContent()).trim(), iso(today));
    assert.equal(await root.evaluate(r => r.hasAttribute('data-open')), false, 'a preset closes the popup');
    await trigger.click();
    await settle(page, 4);
    assert.equal(await root.locator(`[data-cal-cell][data-value="${iso(today)}"]`).getAttribute('data-selected'), '', 'the calendar shows the preset day');
    await presets.filter({ hasText: 'Last 7 days' }).click();
    await settle(page, 4);
    assert.equal((await trigger.textContent()).trim(), `${iso(weekAgo)} – ${iso(today)}`);
});

inStudio('Date Picker picker month (antd): the Calendar opens on the months and a month clicked is written', 'antd-date-picker', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-calendar', 'Calendar']], async (page, id) => {
    await setOn(page, id, 'picker', 'month');
    const [calendar] = await partsOf(page, id, 'antd-calendar');
    const type = await page.evaluate(id => window.midas.doc.get(id).behavior.props.type, calendar);
    assert.equal(type, 'month', 'the Calendar shows the months');
    const root = await play(page, id, 'date-picker-month');
    const trigger = root.locator('[data-press="toggle"]').first();
    await trigger.click();
    await settle(page, 4);
    const cell = root.locator('[data-cal-cell]').nth(2);
    const value = await cell.getAttribute('data-value');
    assert.match(value, /^\d{4}-\d{2}$/, 'a month cell');
    await cell.click();
    await settle(page, 4);
    assert.match(await trigger.textContent(), new RegExp(value), 'the month is written');
});

inStudio("Calendar alone (antd's Calendar header): the year and month Selects move the view, the Month | Year switch shows the days or the months", 'antd-calendar', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-select-option', 'Select Option'], ['antd-select', 'Select'], ['radio', 'Radio'], ['antd-radio-group', 'Radio Group']], async (page, id) => {
    const root = await play(page, id, 'calendar-header', { room: 320 });
    const year = root.locator('.antd-calendar-yearBox'), month = root.locator('.antd-calendar-monthBox');
    const pick = async (box, text) => {
        await box.locator('[data-press="toggle"]').first().click();
        await settle(page, 4);
        await box.locator('[data-toggle]').filter({ hasText: new RegExp(`^${text}$`) }).first().click();
        await settle(page, 4);
    };
    const firstDay = () => root.locator('[data-cal-cell]:not([data-outside])').first().getAttribute('data-value');
    assert.equal((await year.locator('[data-toggle]').count()), 20, "antd's twenty years");
    await pick(year, '2025');
    assert.equal(await firstDay(), '2025-12-01');
    assert.match(await year.locator('[data-mirror-to]').textContent(), /2025/);
    await pick(month, 'Mar');
    assert.equal(await firstDay(), '2025-03-01');
    // Fullscreen (antd's default): a day picked is antd's selected date block, controlItemBgActive under a colorPrimary value.
    const day = root.locator('[data-cal-cell][data-value="2025-03-10"]');
    await day.click();
    await settle(page, 4);
    assert.ok(await day.evaluate(el => el.hasAttribute('data-full') && el.hasAttribute('data-full-selected')), 'a full block, selected');
    // The switch: Year shows the months and hides the month Select; a month picked there is shown, and the view stays.
    await root.locator('.antd-calendar-modeBox [data-toggle]').nth(1).click();
    await settle(page, 4);
    assert.equal(await month.isVisible(), false, 'the month Select is for the days only');
    const june = root.locator('[data-cal-cell][data-value="2025-06"]');
    assert.equal(await june.count(), 1, 'the months of 2025');
    await june.click();
    await settle(page, 4);
    assert.equal(await root.getAttribute('data-cal-type'), 'month', 'the view stays on the months');
    await root.locator('.antd-calendar-modeBox [data-toggle]').nth(0).click();
    await settle(page, 4);
    assert.equal(await firstDay(), '2025-06-01');
    assert.match(await month.locator('[data-mirror-to]').textContent(), /Jun/);
});

inStudio('Date Picker range (antd RangePicker): two days clicked are written as the start and the end', 'antd-date-picker', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-calendar', 'Calendar']], async (page, id) => {
    await setOn(page, id, 'range', true);
    const root = await play(page, id, 'date-picker-range');
    const trigger = root.locator('[data-press="toggle"]').first();
    await trigger.click();
    await settle(page, 4);
    const days = root.locator('[data-cal-cell]:not([aria-disabled])');
    const a = await days.nth(10).getAttribute('data-value'), b = await days.nth(14).getAttribute('data-value');
    await days.nth(10).click();
    await settle(page, 2);
    await root.locator(`[data-cal-cell][data-value="${b}"]`).click();
    await settle(page, 4);
    assert.match(await trigger.textContent(), new RegExp(`${a}.*${b}`), 'start and end are written');
});

inStudio('Date Picker Today (antd v6 showNow): the footer under the calendar picks today and closes the popup; a range has none', 'antd-date-picker', [['antd-day-cell', 'Day Cell'], ['antd-calendar-row', 'Calendar Row'], ['antd-calendar', 'Calendar']], async (page, id) => {
    const root = await play(page, id, 'date-picker-today', { room: 200 });
    const trigger = root.locator('[data-press="toggle"]').first();
    await trigger.click();
    await settle(page, 4);
    const today = root.locator('[data-press-calendar="today"]');
    assert.equal(await today.count(), 1, 'a single date picker has Today');
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-date-picker-today.png') });
    await today.click();
    await settle(page, 4);
    const now = new Date(), iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    assert.equal((await trigger.textContent()).trim(), iso);
    assert.equal(await root.evaluate(n => n.hasAttribute('data-open')), false, 'Today closes the popup');
    await page.evaluate(() => document.querySelector('[aria-label="Close (Esc)"]').click());
    await page.waitForSelector('.play-overlay', { state: 'detached' });
    await setOn(page, id, 'range', true);
    // Play again in the same frame.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector(`.play-overlay [data-node-id="${id}"]`, { state: 'attached' });
    await settle(page, 6);
    const ranged = page.locator(`.play-overlay [data-node-id="${id}"]`);
    await ranged.locator('[data-press="toggle"]').first().click();
    await settle(page, 4);
    assert.equal(await ranged.locator('[data-press-calendar="today"]').count(), 0, 'a range picker has no Today');
});

inStudio('Chart: every type draws marks on the canvas and in Play', 'antd-chart', [], async (page, id) => {
    const types = ['line', 'spline', 'area', 'areaspline', 'column', 'bar', 'scatter', 'bubble', 'waterfall', 'pie', 'donut', 'funnel', 'radar', 'gauge'];
    for (const type of types) {
        await setOn(page, id, 'type', type);
        const marks = await page.evaluate(id => { const doc = window.midas.doc; const plot = doc.descendants(id).find(n => n.behavior?.group === 'plotBox' || n.behavior?.slot === 'plotBox'); return doc.children(plot.id).length; }, id);
        assert.ok(marks > 0, `${type}: ${marks} layers in the plot`);
        await page.screenshot({ path: resolve(ARTIFACTS, `chart-${type}.png`) });
    }
    await setOn(page, id, 'type', 'column');
    // Where the canvas has the parts, and the marks inside the plot, from the root.
    const canvas = await page.evaluate(id => {
        const doc = window.midas.doc;
        const at = n => (n.id === id ? [0, 0] : at(doc.get(n.parentId)).map((v, i) => v + [n.x, n.y][i]));
        const held = k => doc.descendants(id).find(y => y.behavior?.group === k || y.behavior?.slot === k);
        const box = n => [...at(n), n.w, n.h].map(Math.round);
        return { parts: ['titleBox', 'plotBox', 'legendBottom'].map(k => box(held(k))), marks: doc.children(held('plotBox').id).filter(c => c.type === 'frame').map(box) };
    }, id);
    assert.ok(canvas.marks.length > 0, 'the columns are on the canvas');
    const root = await play(page, id, 'chart');
    const drawnAt = await root.evaluate(el => {
        const o = el.getBoundingClientRect(), s = o.width / el.offsetWidth;
        const box = e => { const r = e.getBoundingClientRect(); return [r.x - o.x, r.y - o.y, r.width, r.height].map(v => Math.round(v / s)); };
        const plot = el.querySelector('.antd-chart-plotBox');
        const nodes = [...plot.children].filter(c => c.tagName === 'DIV' && !c.querySelector('svg') && !c.textContent);
        return { parts: ['titleBox', 'plotBox', 'legendBottom'].map(k => box(el.querySelector(`.antd-chart-${k}`))), marks: nodes.map(box) };
    });
    assert.deepEqual(drawnAt, canvas, 'the chart is laid out in Play as on the canvas');
    const drawn = await root.locator('.antd-chart-plotBox > *').count();
    assert.ok(drawn > 0, 'Play draws the marks');
    assert.ok(await root.locator('.antd-chart-legendBottom > *').count() > 0, 'Play draws the legend');
});

inStudio('Input OTP: typing fills the cells and moves on, Backspace clears, a paste spreads', 'antd-input-otp', [['antd-code-cell', 'Code Cell']], async (page, id) => {
    const root = await play(page, id, 'otp');
    const cells = root.locator('[data-otp] [tabindex]');
    assert.equal(await cells.count(), 6);
    const read = async () => (await cells.allTextContents()).join('|');
    const border = () => cells.nth(1).evaluate(el => getComputedStyle(el).borderTopColor);
    const rest = await border();
    await cells.first().focus();
    await page.keyboard.type('12');
    assert.equal(await read(), '1|2||||');
    await page.keyboard.press('ArrowLeft');
    await settle(page, 20);
    assert.notEqual(await border(), rest, 'the focused cell takes the focus border');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Backspace');
    assert.equal(await read(), '1|||||');
    await page.evaluate(() => {
        const data = new DataTransfer();
        data.setData('text', '34 56');
        document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    assert.equal(await read(), '1|3|4|5|6|');
    await settle(page, 4);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-otp.png') });
});

inStudio('Time Picker format HH:mm (antd): no seconds column, and a pick writes hh:mm', 'antd-time-picker', [['button', 'Button'], ['antd-link', 'Link'], ['antd-time-option', 'Time Option'], ['antd-time-panel', 'Time Panel']], async (page, id) => {
    await setOn(page, id, 'format', 'HH:mm');
    const root = await play(page, id, 'time-picker-hm', { room: 200 });
    const trigger = root.locator('[data-press="toggle"]').first();
    await trigger.click();
    await settle(page, 4);
    const column = cls => root.locator(`.antd-time-panel-${cls} > [data-time-option]`);
    assert.equal(await column('secondsBox').count(), 0);
    await column('hoursBox').nth(3).click();
    await column('minutesBox').nth(15).click();
    await settle(page, 4);
    assert.equal((await trigger.textContent()).trim(), '03:15');
});

inStudio('Cascader expandTrigger hover (antd): the pointer on a parent opens the next column and writes nothing', 'antd-cascader', [['antd-cascader-option', 'Cascader Option']], async (page, id) => {
    const options = await partsOf(page, id, 'antd-cascader-option');
    for (const [i, [label, level]] of [['Asia', 1], ['Japan', 2], ['Europe', 1]].entries()) {
        await setOn(page, options[i], 'label', label);
        await setOn(page, options[i], 'level', level);
    }
    await setOn(page, id, 'expandTrigger', 'hover');
    const root = await play(page, id, 'cascader-hover');
    const box = root.locator('[data-cascade]');
    const items = () => shownTexts(box.locator('[data-list-column] > [data-level]'));
    await root.locator('[data-press="toggle"]').first().click();
    await settle(page, 4);
    const before = await root.locator('[data-mirror-to]').textContent();
    await box.locator('[data-list-column] > [data-level]').filter({ hasText: 'Asia' }).hover();
    await settle(page, 4);
    assert.deepEqual(await items(), ['Asia', 'Europe', 'Japan']);
    assert.equal(await root.locator('[data-mirror-to]').textContent(), before);
});
