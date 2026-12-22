// The exported Chart, compiled and rendered to HTML: it draws the plot and the legend from its props, as the canvas and Play do from the node tree.
// It is checked from the source and from a minified copy of builder-core too: the studio's production build generates the export from minified functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as core from '@midas/builder-core';
import { modelFor } from '../../../packages/builder-core/test/helpers/box-template.js';

const require = createRequire(import.meta.url);
const { transformSync, build } = require('esbuild');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const loadCommonJs = code => { const module = { exports: {} }; new Function('require', 'module', 'exports', code)(require, module, module.exports); return module.exports; };

// The wasm core stays the real module (it cannot be bundled); everything that generates the export is minified.
const coreAsIs = { name: 'core-as-is', setup: b => b.onResolve({ filter: /core\/index\.js$/ }, args => ({ path: new URL(args.path, pathToFileURL(args.resolveDir + '/')).href, external: true })) };
const minified = async () => {
    const out = await build({ entryPoints: [fileURLToPath(import.meta.resolve('@midas/builder-core'))], bundle: true, minify: true, write: false, format: 'esm', platform: 'node', plugins: [coreAsIs], logLevel: 'silent' });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
};

function chartFrom(lib) {
    const template = core.TEMPLATES.get('antd-chart');
    const model = modelFor(template);
    const { files, problems } = lib.generateComponent(template, model.binding, model.variables, 'Chart', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(problems, []);
    const { code } = transformSync(files['Chart.jsx'].replace(/^import '\.\/Chart\.css';\n/m, ''), { loader: 'jsx', format: 'cjs', jsx: 'automatic', target: 'es2022' });
    const size = model.variables.collections.find(c => c.id === model.binding.variables.size).modes[2].id;
    return { Chart: loadCommonJs(code).Chart, size, css: files['Chart.css'] };
}

const count = (markup, pattern) => [...markup.matchAll(pattern)].length;

for (const [label, lib] of [['source', () => core], ['minified', minified]]) {
    test(`the exported chart draws its marks and legend from its props (${label})`, async () => {
        const { Chart, size } = chartFrom(await lib());
        const html = props => renderToStaticMarkup(createElement(Chart, { size, ...props }));

        const column = html({});
        assert.equal(count(column, /<rect [^>]*fill="var\(--antd-chart-series-1\)"/g), 6);
        assert.match(column, /<svg class="antd-chart-marks" width="400" height="160"/);
        assert.match(column, />Jan<\/text>/);
        assert.match(column, /class="antd-chart-legendBottom">.*antd-chart-entry.*>Orders</);

        assert.equal(count(html({ data: 'A: 1, 2 | B: 3, 4' }), /<rect /g), 4);
        assert.equal(count(html({ type: 'pie' }), /<path [^>]*fill="var\(--antd-chart-series-\d\)"/g), 3);
        assert.match(html({ type: 'line' }), /<path d="M[^"]+" fill="none" stroke="var\(--antd-chart-series-1\)" stroke-width="\d/);
        for (const type of core.CHART_TYPES ?? []) assert.doesNotMatch(html({ type, markers: true, dataLabels: true }), /NaN|undefined/, type);
        assert.doesNotMatch(html({ legend: 'none' }), /antd-chart-entry/);
    });
}
