// The ColorPicker's colour value: a text read into hue, saturation, brightness and alpha, and written back in antd's formats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseColor, colorText, colorHex, triggerText } from '../src/behavior-engine/color-value.js';

test('parseColor reads hex, rgb and hsb', () => {
    assert.equal(colorHex(parseColor('#1677ff')), '#1677ff');
    assert.equal(colorHex(parseColor('#FFF')), '#ffffff');
    assert.equal(colorHex(parseColor('#1677ff80')), '#1677ff80');
    assert.equal(colorHex(parseColor('rgb(22, 119, 255)')), '#1677ff');
    assert.equal(colorHex(parseColor('rgba(22,119,255,0.5)')), '#1677ff80');
    assert.equal(colorHex(parseColor('hsb(0, 100%, 100%)')), '#ff0000');
});

test('parseColor answers null for an empty or unknown text (antd cleared)', () => {
    for (const text of ['', null, undefined, 'blue', '#12', 'rgb(1,2)']) assert.equal(parseColor(text), null, String(text));
});

test('colorText writes hex, rgb and hsb as antd does', () => {
    const c = parseColor('#1677ff'), half = parseColor('#1677ff80');
    assert.equal(colorText(c, 'hex'), '#1677ff');
    assert.equal(colorText(c, 'rgb'), 'rgb(22,119,255)');
    assert.equal(colorText(half, 'rgb'), 'rgba(22,119,255,0.5)');
    assert.equal(colorText(c, 'hsb'), 'hsb(215, 91%, 100%)');
    assert.equal(colorText(half, 'hsb'), 'hsba(215, 91%, 100%, 0.5)');
});

test('triggerText is antd ColorTrigger text: upper hex, the alpha as a percent, Transparent when cleared', () => {
    assert.equal(triggerText('#1677ff', 'hex'), '#1677FF');
    assert.equal(triggerText('#1677ff80', 'hex'), '#1677FF,50%');
    assert.equal(triggerText('#1677ff', 'rgb'), 'rgb(22,119,255)');
    assert.equal(triggerText('', 'hex'), 'Transparent');
});
