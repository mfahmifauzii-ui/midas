import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { semanticRootCss } from '../src/behavior-engine/tokens.js';

const dir = new URL('../src/behavior-engine/', import.meta.url);
const snapshot = JSON.parse(readFileSync(new URL('../src/base-tokens/base-snapshot.json', import.meta.url), 'utf8'));
const named = [...new Set(readdirSync(dir).filter(f => f.endsWith('-export.js')).flatMap(f => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/\$\{v\('(\w+)'\)\}|var\(--md-(\w+)\)/g)].map(m => m[1] ?? m[2])))];

test('export-only rules name Semantic variables the base data holds, and draw no colour of their own', () => {
    assert.ok(named.length > 8);
    // A role that derives its Semantic variable (`space-4`) is made by Auto Fix, not held by the snapshot.
    const roles = JSON.parse(readFileSync(new URL('../src/base-tokens/roles.json', import.meta.url), 'utf8'));
    const text = JSON.stringify(snapshot) + Object.values(roles).map(r => JSON.stringify(r.base.replace('Semantic/', ''))).join();
    for (const name of named) assert.ok(text.includes(`"${name}"`), name);
    for (const f of readdirSync(dir).filter(f => f.endsWith('-export.js') && f !== 'modal-export.js')) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /#[0-9a-fA-F]{3,8}\b(?![-\w])|rgba?\(\d/, f);
});

test('semanticRootCss: the named variables are written on the root, and again for each theme that changes them', () => {
    const variables = {
        collections: [{ id: 's', name: 'Semantic', modes: [{ id: 'l', name: 'Light' }, { id: 'd', name: 'Dark' }] }],
        items: [{ id: 'a', collectionId: 's', name: 'colorError', type: 'color', values: { l: '#ff0000ff', d: '#aa0000ff' } }, { id: 'b', collectionId: 's', name: 'space8', type: 'number', values: { l: 8, d: 8 } }],
    };
    const css = semanticRootCss(variables, 'x', '.x { gap: var(--md-space8); color: var(--md-colorError); margin: var(--md-gone) }');
    assert.match(css, /\.x \{\n  --md-colorError: #ff0000ff;\n  --md-space8: 8px;\n\}/);
    assert.match(css, /\.x\[data-theme="d"\] \{\n  --md-colorError: #aa0000ff;\n\}/);
    assert.equal(semanticRootCss(variables, 'x', '.x {}'), '.x {}');
});
