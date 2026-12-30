import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compactModeRules } from '../src/library/compact-css.js';

const rule = (sel, vars) => `${sel} {\n${Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n`;
const colors = ['a', 'b', 'c'], sizes = ['s', 'm', 'l'];
const at = (c, s) => `.x[data-color="${c}"][data-size="${s}"]`;
// Each combo: its base, then hover (only where the colour has one), then the dark theme.
const css = ['.x {\n  display: flex;\n}\n', ...colors.flatMap(c => sizes.flatMap(s => [
    rule(at(c, s), { '--x-bg': `bg-${c}`, '--x-h': `h-${s}`, '--x-both': `${c}${s}` }),
    ...(c === 'a' ? [] : [rule(`${at(c, s)}:hover`, { '--x-bg': `hover-${c}` })]),
    rule(`${at(c, s)}[data-theme="d"]`, { '--x-bg': `dark-${c}` }),
])), '.x:focus {\n  outline: 1px;\n}\n'].join('\n');

/** What a root in one colour, size, state and theme reads, by the order of the rules (their specificity is compared apart). */
function read(sheet, c, s, hover, dark) {
    const out = {};
    for (const [, sel, body] of sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        for (const one of sel.trim().split(', ')) {
            if (!one.startsWith('.x[')) continue;
            if (one.includes(':hover') && !hover || one.includes('data-theme') && !dark) continue;
            const wants = [...one.matchAll(/\[data-(color|size)(?:="(\w)")?\]/g)];
            if (wants.some(([, d, v]) => v && v !== (d === 'color' ? c : s))) continue;
            for (const [, k, v] of body.matchAll(/(--[\w-]+): ([^;]+);/g)) out[k] = v;
        }
    }
    return out;
}

test('compactModeRules: a variable is written once per mode of the dimensions it depends on, and reads the same', () => {
    const small = compactModeRules(css);
    for (const c of colors) for (const s of sizes) for (const hover of [false, true]) for (const dark of [false, true]) {
        assert.deepEqual(read(small, c, s, hover, dark), read(css, c, s, hover, dark), `${c} ${s} ${hover} ${dark}`);
    }
    assert.equal(small.match(/--x-h:/g).length, 3);
    assert.ok(small.length < css.length);
    // Every selector keeps its two attributes, so it weighs what it did.
    for (const sel of small.match(/^\.x\[[^{,]*/gm)) assert.equal(sel.match(/\[data-(color|size)/g).length, 2, sel);
    assert.match(small, /\.x \{\n  display: flex;/);
    assert.match(small, /\.x:focus \{/);
});
