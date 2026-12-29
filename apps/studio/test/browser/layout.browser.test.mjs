// Layout and its parts on the canvas and in Play: a created Header, Content and Footer at every Size, and a created Layout (a header, a Menu as the sider, the
// Content, a footer) with each of its three switches off in turn. The same comparison as nav-menu: every canvas node is a Play element within 0.5px and Play
// draws nothing the canvas does not. Writes one pair per case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

// The canvas shows about 840px between its panels, so the 1200 wide parts are made 600 wide (their width is the node's own).
const WIDTH = 600;

async function open(t, template) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `${template}.midas` }));
    // The Layout seeds its header, content and footer slots with their masters, so those are built first (as Layout's seed needs them).
    if (['antd-layout', 'antd-page-header', 'antd-section-header'].includes(template)) for (const dep of ['button', 'icon-button', 'antd-badge', 'antd-breadcrumb-item', 'antd-breadcrumb', 'antd-menu-item', 'antd-avatar', 'antd-profile']) await templateAlone(page, dep, { name: dep });
    if (template === 'antd-layout') for (const dep of ['antd-menu-item', 'antd-menu', 'antd-page-header', 'antd-content', 'antd-footer']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, template);
    await frameComponent(page, id);
    await page.evaluate(([id, w]) => { window.midas.select([id]); window.midas.setProperty('w', w); }, [id, WIDTH]);
    await settle(page, 4);
    return { page, browser, id, errors };
}

for (const template of ['antd-page-header', 'antd-section-header', 'antd-content', 'antd-footer']) {
    test(`a created ${template} measures the same on the canvas and in Play at every Size, within 0.5px`, async t => {
        const { page, browser, id, errors } = await open(t, template);
        const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
        const sizeColl = master.behavior.variables.size;
        const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);
        const failures = [];
        for (const mode of modes) {
            await page.locator('[data-inspector-tab="design"]').click();
            await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
            await page.evaluate(() => document.fonts.ready);
            await settle(page, 6);
            const m = await measurePair(page, browser, id, `${template} ${mode.name}`, `pair-${template}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
            failures.push(...m.failures);
        }
        assert.deepEqual(errors, [], 'console errors while measuring');
        assert.deepEqual(failures, [], 'canvas and Play differ');
    });
}

// PageHeader's menu button and a one-line title: the long title is cut to the row on the canvas and in Play alike.
test('a PageHeader with a menu button and a truncated long title measures the same on the canvas and in Play at every Size', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-page-header');
    await setProp(page, 'hasMenuButton', true);
    await setProp(page, 'title', 'A very long page name that cannot fit on one line of a narrow header '.repeat(4));
    await setProp(page, 'truncate', true);
    assert.match(await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.type === 'text' && n.name === 'title').text, id), /very long page name/, 'the long title is on the canvas');
    await page.evaluate(([id, w]) => { window.midas.select([id]); window.midas.setProperty('w', w); }, [id, 360]);
    await settle(page, 6);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);
    const failures = [];
    const pick = async mode => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
    };
    // The canvas keeps the text widths it measured before the fonts arrived until its Size changes: visit every Size twice before measuring.
    for (const mode of [...modes, ...modes]) await pick(mode);
    for (const mode of modes) {
        await pick(mode);
        const m = await measurePair(page, browser, id, `page-header menu truncate ${mode.name}`, `pair-page-header-menu-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
        failures.push(...m.failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

// The Layout and its Content have no fill of their own (antd's Content is transparent over the page), so the instance gets a white one: the canvas stage behind it is grey and Play's is white.
test('a created Layout measures the same on the canvas and in Play, with each switch off in turn, within 0.5px', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-layout');
    await page.evaluate(() => window.midas.setProperty('fill', '#ffffff'));
    // The sider's logo slot starts with a placeholder rectangle: 32 high, across the sider (antd's demo logo).
    const logo = await page.evaluate(id => { const n = window.midas.doc.descendants(id).find(x => x.name === 'Logo placeholder'); return n && { h: n.h, sizing: n.layoutSizingH, bound: Object.keys(n.vars ?? {}).sort() }; }, id);
    assert.deepEqual(logo, { h: 32, sizing: 'fill', bound: ['fills.0', 'h', 'radius'] });
    await settle(page, 4);
    const failures = [];
    const cases = [['all', {}], ['no-header', { hasHeader: false }], ['no-sider', { hasHeader: true, hasSider: false }], ['no-footer', { hasSider: true, hasFooter: false }], ['only-content', { hasHeader: false, hasSider: false }], ['no-logo', { hasHeader: true, hasSider: true, hasFooter: true, hasLogo: false }], ['light-sider', { hasLogo: true, siderTheme: 'light' }], ['collapsed', { hasLogo: false, collapsed: true }]];
    for (const [name, props] of cases) {
        for (const [prop, value] of Object.entries(props)) {
            // A mode is chosen by its name (the select's values are mode ids).
            if (prop === 'siderTheme') { await page.locator('#inspector-tab-behavior').click(); await page.locator('select[data-bp-prop="siderTheme"]').selectOption({ label: value }); }
            else await setProp(page, prop, value);
        }
        await settle(page, 6);
        // antd Sider collapsed: the sider's Menu folds (its inlineCollapsed).
        if (name === 'collapsed') assert.equal(await page.evaluate(id => { const d = window.midas.doc; return d.descendants(id).find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-menu')?.behavior?.props?.inlineCollapsed; }, id), true, 'the Menu is collapsed');
        const m = await measurePair(page, browser, id, `layout ${name}`, `pair-layout-${name}`, { outline: false, maskEdges: true });
        failures.push(...m.failures);
    }
    // Collapsed, the logo placeholder does not hold the sider at its old width: the sider is as wide as the folded Menu.
    for (const [prop, value] of [['collapsed', false], ['hasSider', true], ['hasLogo', true], ['hasHeader', true], ['hasFooter', true], ['collapsed', true]]) await setProp(page, prop, value);
    await settle(page, 6);
    const widths = await page.evaluate(id => {
        const d = window.midas.doc, all = d.descendants(id);
        const logo = all.find(x => x.name === 'Logo placeholder'), menu = all.find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-menu');
        let sider = menu; while (sider && sider.name !== 'siderBox') sider = d.get(sider.parentId);
        if (!logo || !menu || !sider) return { missing: [!!logo, !!menu, !!sider, all.map(n => n.name).join()] };
        return { logo: logo.w, menu: menu.w, sider: sider.w };
    }, id);
    assert.equal(widths.missing, undefined, JSON.stringify(widths.missing));
    assert.ok(widths.menu < 100, `the Menu folds: ${widths.menu}`);
    assert.equal(widths.sider, widths.menu, 'the sider is as wide as its Menu');
    assert.ok(widths.logo <= widths.menu, `the logo follows: ${widths.logo}`);
    const folded = await measurePair(page, browser, id, 'layout collapsed with logo', 'pair-layout-collapsed-logo', { outline: false, maskEdges: true });
    failures.push(...folded.failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

// antd's other arrangements: the sider on the right, a Menu across the header, and a Layout inside the content (the sider then stands the full height).
test('a Layout takes a right sider, a header menu and a nested Layout, and they measure the same in Play', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-layout');
    await page.evaluate(() => window.midas.setProperty('fill', '#ffffff'));
    const boxes = () => page.evaluate(id => {
        const d = window.midas.doc, all = d.descendants(id), tpl = n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId;
        const of = name => all.find(n => n.name === name);
        return { sider: of('siderBox')?.x, main: of('mainBox')?.x, siderH: of('siderBox')?.h, mainH: of('mainBox')?.h, header: all.filter(n => tpl(n) === 'antd-menu' && d.get(d.get(n.parentId)?.parentId)?.name === 'headerBox').map(n => n.behavior.props.mode), headerDirection: all.filter(n => n.name === 'itemsBox').map(n => n.layout) };
    }, id);
    const failures = [];
    const measure = async name => { await settle(page, 6); failures.push(...(await measurePair(page, browser, id, `layout ${name}`, `pair-layout-${name}`, { outline: false, maskEdges: true })).failures); };

    await setProp(page, 'siderPosition', 'right');
    let at = await boxes();
    assert.ok(at.sider > at.main, `the sider is on the right: ${JSON.stringify(at)}`);
    await measure('sider-right');
    await setProp(page, 'siderPosition', 'left');

    // The PageHeader gives way to a Menu, which lies across the header.
    await page.evaluate(id => {
        const d = window.midas.doc, header = d.descendants(id).find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-page-header');
        const slot = d.get(header.parentId), menu = d.data.pages.flatMap(p => p.nodes).find(n => n.component && n.behavior?.templateId === 'antd-menu');
        window.midas.select([header.id]);
        window.midas.actions.delete();
        window.midas.instantiate(menu.id, null, slot);
    }, id);
    await settle(page, 6);
    at = await boxes();
    assert.deepEqual(at.header, ['horizontal'], JSON.stringify(at));
    assert.equal(await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-page-header').length, id), 0, 'the Menu took the PageHeader\'s place');
    const prop = async (name, value) => { await page.evaluate(n => window.midas.select([n]), id); await setProp(page, name, value); await settle(page, 6); };
    await prop('collapsible', true);
    await measure('trigger');
    await prop('collapsed', true);
    await measure('trigger-collapsed');
    await prop('collapsed', false);
    // In Play the trigger folds the sider and unfolds it again, as the export does.
    await page.evaluate(n => window.midas.select([n]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    const read = () => page.evaluate(() => {
        const root = document.querySelector('.play-overlay .antd-layout'), w = q => Math.round(root.querySelector(q)?.offsetWidth ?? -1);
        const labels = [...root.querySelectorAll('.antd-layout-siderBox .antd-menu-item-label')];
        return { sider: w('.antd-layout-siderBox'), menu: w('.antd-layout-siderBox .antd-menu'), item: w('.antd-layout-siderBox .antd-menu-item'), logo: w('.antd-layout-logoBox'), content: w('.antd-layout-mainBox'), labels: labels.filter(l => l.getClientRects().length).length };
    });
    const before = await read();
    await page.locator('.play-overlay .antd-layout-triggerBox').click();
    await page.waitForTimeout(400);
    const shut = await read();
    await page.screenshot({ path: ARTIFACTS + '/layout-play-folded.png' });
    await page.locator('.play-overlay .antd-layout-triggerBox').click();
    await page.waitForTimeout(400);
    const again = await read();
    assert.equal(shut.sider, 80);
    assert.equal(shut.labels, 0);
    assert.ok(shut.menu <= 80 && shut.item <= 80 && shut.content > before.content, JSON.stringify(shut));
    assert.deepEqual(again, before);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.play-overlay', { state: 'detached' });
    // One that starts folded unfolds.
    await prop('collapsed', true);
    await page.evaluate(n => window.midas.select([n]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    await page.locator('.play-overlay .antd-layout-triggerBox').click();
    await page.waitForTimeout(400);
    const unfolded = await read();
    assert.deepEqual([unfolded.sider, unfolded.menu, unfolded.labels], [240, 240, 3], JSON.stringify(unfolded));
    // The collapsed items' tooltips take an Escape of their own first.
    await page.mouse.move(2, 400);
    while (await page.locator('.play-overlay').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    await prop('collapsed', false);
    await prop('collapsible', false);
    await measure('header-menu');

    // antd's full height sider: the outer Layout keeps the sider alone, its content is a Layout with the header and footer.
    for (const [prop, value] of [['hasHeader', false], ['hasFooter', false]]) await setProp(page, prop, value);
    await page.evaluate(id => {
        const d = window.midas.doc, content = d.descendants(id).find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-content');
        const slot = d.get(content.parentId), layout = d.data.pages.flatMap(p => p.nodes).find(n => n.component && n.behavior?.templateId === 'antd-layout');
        window.midas.select([content.id]);
        window.midas.actions.delete();
        window.midas.instantiate(layout.id, null, slot);
        const inner = d.descendants(slot.id).find(n => n.isInstance && n.sourceId === layout.id);
        window.midas.select([inner.id]);
    }, id);
    await setProp(page, 'hasSider', false);
    await page.evaluate(id => window.midas.select([id]), id);
    await settle(page, 6);
    at = await boxes();
    assert.ok(at.mainH > 200, `the nested Layout is in the content: ${JSON.stringify(at)}`);
    assert.equal(at.siderH, at.mainH, 'the sider stands the full height');
    await measure('nested');
    assert.deepEqual(errors, [], 'console errors');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

// Generate Design System itself: its ready-made Full Sider beside the Layout's demo (antd's full height sider, a Layout in a Layout).
test('Generate Design System makes a Full Sider Layout: the sider stands beside the header, the content and the footer', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'full-sider.midas' }));
    await createFromPanel(page, 'antd-layout');
    const at = await page.evaluate(() => {
        const home = window.midas.doc.data.pages.find(p => p.nodes.some(n => n.name === 'Full Sider'));
        window.midas.switchPage(home.id);
        const d = window.midas.doc, outer = d.nodes.find(n => n.name === 'Full Sider'), all = d.descendants(outer.id);
        const inner = all.find(n => n.isInstance && n.sourceId === outer.sourceId), under = d.descendants(inner.id);
        window.midas.select([outer.id]);
        const h = (list, name) => Math.round(list.find(n => n.name === name)?.h ?? -1);
        return { id: outer.id, sider: h(all, 'siderBox'), column: Math.round(inner.h), header: h(under, 'headerBox'), footer: h(under, 'footerBox'), siders: all.filter(n => n.name === 'siderBox').length };
    });
    await settle(page, 8);
    await page.screenshot({ path: `${ARTIFACTS}/full-sider.png` });
    assert.equal(at.siders, 1, JSON.stringify(at));
    assert.ok(at.header > 0 && at.footer > 0, `the header and footer are beside the sider: ${JSON.stringify(at)}`);
    assert.equal(at.sider, at.column, `the sider stands the full height: ${JSON.stringify(at)}`);
    assert.deepEqual(errors, [], 'console errors');
});
