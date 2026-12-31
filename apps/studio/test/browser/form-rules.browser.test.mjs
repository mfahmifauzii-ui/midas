// The rules of a FormItem in Play, for every control it can hold: written in the Behavior panel, run by a submit button and by the control's own change. The
// message, the control's status and the status icon follow; a submit button navigates only when every rule passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { emptySlot, cleanStage, frameComponent, isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

const MESSAGE = 'This field is required';

/** A FormItem with one rule (added in the panel) around a control, over a submit button, in Play. */
async function formInPlay(page, templateId, deps, { props = {}, rule, item = {} } = {}) {
    for (const dep of [...deps, 'button']) await templateAlone(page, dep, { name: dep });
    const masterOf = id => page.evaluate(id => window.midas.doc.get(id).sourceId, id);
    const control = await masterOf(await templateAlone(page, templateId, { name: templateId }));
    const id = await templateAlone(page, 'formitem', { name: 'formitem' });
    await frameComponent(page, id, { fill: '#ffffff' });
    // A new Form Item holds the Input seeded into it: out first, so the slot holds the control under test alone.
    await emptySlot(page, await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.propBind?.slot === 'control')?.id, id));
    const [controlId, buttonId] = await page.evaluate(([id, control]) => {
        const doc = window.midas.doc, all = () => doc.data.pages.flatMap(p => p.nodes);
        const holder = doc.descendants(id).find(n => n.behavior?.slot === 'control' || n.propBind?.slot === 'control');
        window.midas.instantiate(control, null, holder);
        const button = all().find(n => n.component && n.behavior?.templateId === 'button');
        window.midas.instantiate(button.id, null, doc.get(doc.get(id).parentId));
        const b = all().filter(n => n.isInstance && n.sourceId === button.id).at(-1);
        window.midas.transaction('Place', () => { b.x = 20; b.y = 20; doc.touch(b); });
        return [doc.descendants(id).find(n => n.isInstance && n.sourceId === control)?.id, b.id];
    }, [id, control]);
    assert.ok(controlId, 'the FormItem holds the control');
    const setOn = async (node, values) => {
        await page.evaluate(id => window.midas.select([id]), node);
        for (const [name, value] of Object.entries(values)) { await setProp(page, name, value); await settle(page, 2); }
    };
    await setOn(buttonId, { htmlType: 'submit' });
    await setOn(controlId, props);
    await setOn(id, item);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="rule-add"]').click();
    await settle(page, 4);
    await page.waitForSelector('[data-bp-field="check"]');
    if (rule) {
        await page.locator('[data-bp-field="check"]').selectOption(rule.check);
        await page.locator('[data-bp-field="value"]').fill(String(rule.value));
        await page.keyboard.press('Enter');
        await settle(page, 2);
    }
    await page.screenshot({ path: resolve(ARTIFACTS, `form-rules-panel-${templateId}.png`) });
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = page.locator(`.play-overlay [data-node-id="${id}"]`);
    await root.waitFor({ state: 'attached' });
    await settle(page, 6);
    const field = root.locator('.formitem-controlBox');
    return {
        root, field, control: page.locator(`.play-overlay [data-node-id="${controlId}"]`),
        submit: () => page.locator(`.play-overlay [data-node-id="${buttonId}"]`).click(),
        help: () => root.locator('[data-form-help]').allTextContents(),
        shot: name => page.screenshot({ path: resolve(ARTIFACTS, `form-rules-${name}.png`) }),
    };
}

function inForm(title, templateId, deps, options, run) {
    test(title, async t => {
        const stop = await ensureDevServers();
        t.after(stop);
        mkdirSync(ARTIFACTS, { recursive: true });
        const browser = await launchBrowser();
        t.after(() => browser.close());
        const { page, errors } = await openImportedFile(browser, cleanStage(isolatedStage({ name: `form-${templateId}.midas`, allIcons: true })));
        const form = await formInPlay(page, templateId, deps, options);
        assert.deepEqual(await form.help(), [], 'nothing is checked before a change');
        await run(form, page);
        assert.deepEqual(errors, [], 'console errors');
    });
}

/** Presses submit on an empty control, uses the control, and expects the message to come and go. */
const required = (title, templateId, deps, act, options = {}) => inForm(`${title}: a required field says so on submit and lets go once it is filled`, templateId, deps, options, async (form, page) => {
    await form.submit();
    await settle(page, 4);
    assert.deepEqual(await form.help(), [MESSAGE]);
    assert.ok(await form.root.getAttribute('data-is-error') !== null);
    await form.shot(templateId);
    await act(form, page);
    await settle(page, 6);
    assert.deepEqual(await form.help(), []);
    assert.equal(await form.root.getAttribute('data-is-error'), null);
});

const borderOf = locator => locator.evaluate(el => { const s = getComputedStyle(el); return [s.borderTopColor, s.outlineColor]; });

required('Input', 'input', [], async (form, page) => {
    const error = await form.root.locator('[data-form-help]').evaluate(el => getComputedStyle(el).color);
    assert.ok((await borderOf(form.control)).includes(error), 'the border takes the colour of the message');
    await form.shot('input-error');
    await form.field.locator('input').pressSequentially('a');
    await settle(page, 6);
    assert.equal(await form.control.getAttribute('data-feedback'), 'success');
    await form.shot('input-success');
}, { item: { hasFeedback: true } });
required('Select', 'antd-select', ['antd-select-option'], async (form, page) => {
    await form.control.locator('.antd-select-trigger').click();
    await form.control.locator('[role="option"]').first().click();
});
required('Date Picker', 'antd-date-picker', ['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'antd-time-option', 'antd-time-panel'], async (form, page) => {
    await form.shot('date-picker-error');
    await form.control.locator('.antd-date-picker-trigger').click();
    await form.control.locator('.antd-day-cell').nth(10).click();
}, { item: { hasFeedback: true } });
required('Checkbox', 'checkbox', [], async form => form.control.click());
required('Switch', 'switch', [], async form => form.control.click());
required('Checkbox Group', 'antd-checkbox-group', ['checkbox'], async form => form.control.locator('.checkbox').first().click());
required('Radio Group', 'antd-radio-group', ['radio'], async form => form.control.locator('.radio').first().click());
required('Input OTP', 'antd-input-otp', ['antd-code-cell'], async (form, page) => {
    const cells = form.control.locator('[data-otp] [tabindex]');
    const error = await form.root.locator('[data-form-help]').evaluate(el => getComputedStyle(el).color);
    assert.ok((await borderOf(cells.first())).includes(error), 'each cell takes the colour of the message');
    await cells.first().click();
    await page.keyboard.type('12');
});
inForm('Rate: a minimum is checked when a star is clicked', 'antd-rate', ['antd-rate-star'], { rule: { check: 'min', value: 3 } }, async (form, page) => {
    await form.control.locator('.antd-rate-star').first().click();
    await settle(page, 4);
    assert.deepEqual(await form.help(), [MESSAGE]);
    await form.control.locator('.antd-rate-star').nth(3).click();
    await settle(page, 4);
    assert.deepEqual(await form.help(), []);
});
inForm('Slider: a maximum is checked as the value moves', 'antd-slider', [], { rule: { check: 'max', value: 50 } }, async (form, page) => {
    const box = await form.control.boundingBox();
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
    await settle(page, 4);
    assert.deepEqual(await form.help(), [MESSAGE]);
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height / 2);
    await settle(page, 4);
    assert.deepEqual(await form.help(), []);
});
inForm('InputNumber: a minimum is a number, not a length', 'inputnumber', [], { rule: { check: 'min', value: 18 } }, async (form, page) => {
    await form.field.locator('input').fill('9');
    await settle(page, 4);
    assert.deepEqual(await form.help(), [MESSAGE]);
    await form.field.locator('input').fill('20');
    await settle(page, 4);
    assert.deepEqual(await form.help(), []);
});
inForm('On blur the rules wait for the focus to leave', 'input', [], { rule: { check: 'min', value: 3 }, item: { validateTrigger: 'blur' } }, async (form, page) => {
    await form.field.locator('input').pressSequentially('ab');
    await settle(page, 4);
    assert.deepEqual(await form.help(), [], 'not while typing');
    await page.keyboard.press('Tab');
    await settle(page, 4);
    assert.deepEqual(await form.help(), [MESSAGE]);
});
