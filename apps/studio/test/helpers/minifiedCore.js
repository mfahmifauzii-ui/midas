// builder-core as the studio's production build ships it: minified. The wasm core stays the real module (it cannot be bundled).
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { build } = createRequire(import.meta.url)('esbuild');
const coreAsIs = { name: 'core-as-is', setup: b => b.onResolve({ filter: /core\/index\.js$/ }, args => ({ path: new URL(args.path, pathToFileURL(args.resolveDir + '/')).href, external: true })) };

export async function minifiedCore() {
    const out = await build({ entryPoints: [fileURLToPath(import.meta.resolve('@midas/builder-core'))], bundle: true, minify: true, write: false, format: 'esm', platform: 'node', plugins: [coreAsIs], logLevel: 'silent' });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
}
