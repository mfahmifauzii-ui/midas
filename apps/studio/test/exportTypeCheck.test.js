// The Generate code output of every built-in template is a .tsx that the TypeScript compiler accepts (strict, react-jsx, the real @types/react).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentNameOf, generateComponent, TEMPLATES } from '@midas/builder-core';
import { codeBundle, codeDownloads } from '../src/engine/behaviorPanel.js';
import { modelFor } from '../../../packages/builder-core/test/helpers/box-template.js';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__generated__');

test('every template exports a .tsx that type-checks', () => {
    const virtual = new Map([[path.join(dir, 'css.d.ts'), "declare module '*.css';\n"]]);
    const missing = [];
    for (const template of [...TEMPLATES.values()]) {
        const { variables, binding, frame, created } = modelFor(template);
        const name = componentNameOf(template);
        const { files, problems } = generateComponent(template, binding, variables, name, frame, id => created.filter(n => n.parentId === id), { themes: true, composed: id => modelFor(TEMPLATES.get(id)).binding });
        // A component's helper modules (Descriptions' rows rule) are compiled beside it.
        for (const [file, text] of Object.entries(files ?? {})) if (file.endsWith('.ts')) virtual.set(path.join(dir, file), text);
        const tsx = files?.[`${name}.tsx`];
        if (tsx) virtual.set(path.join(dir, `${name}.tsx`), tsx);
        else missing.push(`${name}: ${files ? Object.keys(files).join(', ') : JSON.stringify(problems).slice(0, 200)}`);
    }
    const options = { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], skipLibCheck: true };
    const host = ts.createCompilerHost(options);
    const { fileExists, readFile, getSourceFile, directoryExists } = host;
    host.fileExists = f => virtual.has(path.normalize(f)) || fileExists(f);
    host.directoryExists = d => path.normalize(d) === dir || !!directoryExists?.(d);
    host.readFile = f => virtual.get(path.normalize(f)) ?? readFile(f);
    host.getSourceFile = (f, lang, ...rest) => (virtual.has(path.normalize(f)) ? ts.createSourceFile(f, virtual.get(path.normalize(f)), lang) : getSourceFile(f, lang, ...rest));
    const errors = ts.getPreEmitDiagnostics(ts.createProgram([...virtual.keys()], options, host))
        .map(d => `${d.file ? path.basename(d.file.fileName) : ''}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
    assert.deepEqual({ missing, errors }, { missing: [], errors: [] });
});

test('Generate hands out every component the code imports', () => {
    const generate = template => {
        const { variables, binding, frame, created } = modelFor(template);
        return generateComponent(template, binding, variables, componentNameOf(template), frame, id => created.filter(n => n.parentId === id), { themes: true, composed: id => modelFor(TEMPLATES.get(id)).binding });
    };
    const missing = [];
    for (const template of TEMPLATES.values()) {
        const files = codeBundle(template, TEMPLATES, generate).flatMap(codeDownloads);
        const names = new Set(files.map(f => f.name.replace(/\.tsx?$/, '')));
        for (const file of files) for (const [, from] of file.text.matchAll(/from '\.\/([\w-]+)'/g)) if (!names.has(from)) missing.push(`${componentNameOf(template)}: ${from}`);
    }
    assert.deepEqual([...new Set(missing)], []);
});
