// The *-export.js passes add to the generated text by `.replace`, which says nothing when its pattern is no longer there: the export just loses the feature. Every such call of
// every template's export must find its pattern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { componentNameOf, generateComponent, TEMPLATES } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

/** Calls that may find nothing, as `file: pattern`. */
const MAY_MISS = new Set([
    'suggest-export.js: /^open$/', // renames the one prop called `open` in a list of names
    'form-export.js: const report = (value: unknown) => { ', // run on each line of the rules code; one line is the target
]);

test('every text patch of every export finds its pattern', () => {
    const missed = new Set();
    let calls = 0, template;
    const real = { replace: String.prototype.replace, replaceAll: String.prototype.replaceAll };
    const limit = Error.stackTraceLimit;
    Error.stackTraceLimit = 2;
    for (const method of ['replace', 'replaceAll']) {
        String.prototype[method] = function (pattern, to) {
            const caller = /([\w-]+-export\.js):\d+:\d+/.exec(new Error().stack.split('\n')[2] ?? '');
            if (caller) {
                calls++;
                if (typeof pattern === 'string' ? !this.includes(pattern) : String(this).search(pattern) < 0) missed.add(`${caller[1]}: ${pattern}  (${template.id})`);
            }
            return real[method].call(this, pattern, to);
        };
    }
    try {
        for (template of TEMPLATES.values()) {
            const { variables, binding, frame, created } = modelFor(template);
            generateComponent(template, binding, variables, componentNameOf(template), frame, id => created.filter(n => n.parentId === id), { themes: true, composed: id => modelFor(TEMPLATES.get(id)).binding });
        }
    } finally {
        Object.assign(String.prototype, real);
        Error.stackTraceLimit = limit;
    }
    assert.ok(calls > 100, `only ${calls} patches were seen`);
    assert.deepEqual([...missed].filter(m => !MAY_MISS.has(m.replace(/ {2}\([\w-]+\)$/, ''))), []);
});
