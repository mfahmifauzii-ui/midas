import { test } from 'node:test';
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { cases, find, splitProps } from './derived.mjs';

for (const [name, run] of Object.entries(cases)) test(name, (t) => {
    const { doc, controls, problem, added } = run();
    t.diagnostic(`controls: ${JSON.stringify(controls)}`);
    assert.ok(existsSync(new URL(`./out/merged-${name}.midas`, import.meta.url)));
    t.diagnostic(`behaviorProblem: ${JSON.stringify(problem)}`);
    t.diagnostic(`new diagnostics: ${added.length} ${JSON.stringify(added).slice(0, 700)}`);
    if (name === 'stale-instance') t.diagnostic(`opacity master/old/copy: ${['main', 'inst-start', 'copy-inst-start'].map(id => find(doc, id)?.opacity)}`);
    if (name === 'two-props') t.diagnostic(`props ${JSON.stringify(find(doc, 'inst-start').behavior.props)} / label layer "${find(doc, 'inst-start-label').text}"`);
});

// The winner of a concurrent write is random per client, so one merge says little: count over many.
for (const [name, run] of Object.entries(cases)) test(`${name}: how often the merge cannot be opened`, (t) => {
    let broken = 0;
    for (let i = 0; i < 40; i++) if (run().problem) broken++;
    run(); // leave one merged file behind for the browser check
    t.diagnostic(`${broken} of 40 merges fail the behavior check`);
});

test('two-props with one entry per prop: every merge opens and keeps both edits', () => {
    for (let i = 0; i < 40; i++) {
        const { doc, problem } = splitProps();
        const { props } = find(doc, 'inst-start').behavior;
        assert.deepStrictEqual([problem, props.label, props.hasIcon, find(doc, 'inst-start-label').text], [null, 'From A', false, 'From A']);
    }
});
