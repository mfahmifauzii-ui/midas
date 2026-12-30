import test from 'node:test';
import assert from 'node:assert/strict';
import { componentPage, homePage, type DocsContext } from '../src/lib/docs-site.js';

const props = [
    { name: 'variant', type: 'enum', values: { a: 'Solid', b: 'Outlined' }, def: 'Solid', label: 'The look' },
    { name: 'disabled', type: 'boolean', def: false },
    { name: 'closable', type: 'boolean', def: true },
    { name: 'label', type: 'string', demo: 'Save' },
];
const comp = { name: 'Button', exportName: 'Button', props, doc: { category: 'Action' } };
const ctx = { slug: 'ds', libraryName: 'DS', origin: 'http://x', seq: 1, latest: true, docsPublic: false, versions: [{ seq: 1, releaseNotes: null, publishedAt: 0 }], info: { packageName: '@midas/ds', version: '1.0.1', icons: [], components: [comp] } } as unknown as DocsContext;

const card = { ...comp, name: 'Card', exportName: 'Card', examples: [{ title: 'With tabs', text: 'Two panels.', props: { closable: false } }] };

test('componentPage: a component with no named case has no Examples, the playground covers its props', () => {
    const page = componentPage(ctx, comp as never);
    assert.doesNotMatch(page, /id="examples"|href="#examples"|id="demo-/);
    assert.match(page, /id="playground"/);
    assert.match(page, /id="search"/);
    assert.match(homePage(ctx), /id="search"/);
});

test('componentPage: each named case has a stage and its code, and the page lists them', () => {
    const page = componentPage(ctx, card as never);
    assert.match(page, /id="demo-case-with-tabs"/);
    assert.match(page, /href="#demo-case-with-tabs"/);
    assert.deepEqual([...page.matchAll(/id="demo-([a-z-]+)"/g)].map(m => m[1]), ['case-with-tabs']);
    assert.match(page.replace(/<span class="t-[a-z]">|<\/span>/g, ''), /&lt;Card closable=\{false\} \/&gt;/);
});

test('componentPage: laid out as Modula: crumbs, category pill, playground with controls, then examples with tabs', () => {
    const page = componentPage(ctx, { ...card, name: 'Button' } as never);
    assert.match(page, /class="d-crumb"[^>]*>DS <i>\/<\/i> <b>Button<\/b>/);
    assert.match(page, /class="d-pill">Action</);
    assert.ok(page.indexOf('id="playground"') < page.indexOf('id="examples"'));
    assert.match(page, /id="controls"/);
    assert.match(page, /data-bg="dots"/);
    assert.match(page, /data-tab="code"/);
    assert.match(page, /On this page/);
    assert.match(page, /class="d-count">1</);
});

test('the docs styles lose to the library styles: they sit in a layer declared before midas', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(componentPage(ctx, comp as never))![1]!.trim();
    assert.match(css, /^@layer docs,midas;\s*@layer docs\s*\{/);
    assert.match(css, /\}\s*$/);
    assert.match(css, /--bg:#242426;--surface:#1a1a1d/); // Midas Studio's dark
});

test('componentPage: a component with no props has no empty controls panel', () => {
    const page = componentPage(ctx, { ...comp, props: [] } as never);
    assert.doesNotMatch(page, /id="controls"/);
});

test('no class of the docs chrome can meet a published component class (.card, .switch, .tabs, .tag)', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(componentPage(ctx, comp as never))![1]!;
    const bare = [...css.matchAll(/\.([a-z][a-z-]*)/g)].map(m => m[1]!).filter(n => !n.startsWith('d-') && !n.startsWith('t-'));
    assert.deepEqual([...new Set(bare)], []);
});

test('the sidebar groups related components, groups and members in the order of the Design System', () => {
    const of = (name: string, group?: { name: string; order: number }) => ({ ...comp, name, exportName: name.replace(/ /g, ''), key: name, group, doc: undefined });
    const info = { ...ctx.info, components: [of('Loose'), of('Tab Pane', { name: 'Tabs', order: 602 }), of('Icon Button', { name: 'Button', order: 1 }), of('Tabs', { name: 'Tabs', order: 600 }), of('Button', { name: 'Button', order: 0 }), of('Layout', { name: 'Layout', order: 200 })] };
    const nav = /<nav>([\s\S]*?)<\/nav>/.exec(componentPage({ ...ctx, info } as never, comp as never))![1]!;
    assert.deepEqual([...nav.matchAll(/<h4>(.*?)<\/h4>|data-name="(.*?)"/g)].map(m => m[1] ?? m[2]), ['Button', 'button', 'icon button', 'Layout', 'layout', 'Tabs', 'tabs', 'tab pane', 'Other', 'loose']);
});

test('componentPage: the design tokens of a component are listed, to be filled from its preview', () => {
    const page = componentPage(ctx, { ...comp, tokens: { root: 'button', names: ['--button-bg', '--button-height'] } } as never);
    assert.match(page, /<h2 id="tokens">Design tokens<\/h2>/);
    assert.match(page, /data-token="--button-height"/);
    assert.match(page, /href="#tokens"/);
    assert.doesNotMatch(componentPage(ctx, comp as never), /id="tokens"/);
});
