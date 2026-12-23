// Spike only: merges no single tab ever produced, on the behavior fixture. Writes out/merged-<case>.midas.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as Y from 'yjs';
import { behaviorProblem, diagnoseDocument } from '../../packages/builder-core/src/index.js';
import { fromY, toY } from './mirror.mjs';
import { fork, replay, sync, LOCAL } from './ops.mjs';

const PAGE = 'page-components';
const fixture = () => JSON.parse(readFileSync(new URL('../../scripts/fixtures/behavior-fixture.midas', import.meta.url), 'utf8'));
const out = new URL('./out/', import.meta.url);

const nodes = doc => fromY(doc).pages.find(p => p.id === PAGE).nodes;
const find = (doc, id) => nodes(doc).find(n => n.id === id);
const set = (doc, nodeId, prop, value) => replay(doc, [{ pageId: PAGE, nodeId, prop, value }]);
const remove = (doc, ids) => doc.transact(() => ids.forEach(id => doc.getMap('pages').get(PAGE).get('nodes').delete(id)), LOCAL);
/** Copy an instance subtree with new ids, as a paste would. */
function copy(doc, rootId) {
    const all = nodes(doc), ids = new Set([rootId]);
    for (let grew = true; grew;) { grew = false; for (const n of all) if (ids.has(n.parentId) && !ids.has(n.id)) { ids.add(n.id); grew = true; } }
    const tree = all.filter(n => ids.has(n.id));
    doc.transact(() => {
        const target = doc.getMap('pages').get(PAGE).get('nodes');
        tree.forEach((n, i) => {
            const clone = { ...n, id: `copy-${n.id}`, parentId: n.id === rootId ? n.parentId : `copy-${n.parentId}`, y: n.id === rootId ? n.y + 200 : n.y, _z: all.length + i };
            target.set(clone.id, new Y.Map(Object.entries(clone)));
        });
    }, LOCAL);
}

const findings = data => new Set(diagnoseDocument(data).map(f => JSON.stringify(f)));

export function run(name, editA, editB) {
    const a = toY(fixture()), b = fork(a), base = findings(fromY(a));
    editA(a);
    editB(b);
    // Controls: a merge only counts against Yjs when each side alone passes the checks.
    const controls = { base: behaviorProblem(fixture()), onlyA: behaviorProblem({ ...fromY(a), assets: fixture().assets }), onlyB: behaviorProblem({ ...fromY(b), assets: fixture().assets }) };
    sync(a, b);
    const merged = { ...fromY(a), name: `Spike ${name}`, assets: fixture().assets };
    mkdirSync(out, { recursive: true });
    writeFileSync(new URL(`merged-${name}.midas`, out), JSON.stringify(merged));
    return { doc: a, controls, problem: behaviorProblem(merged), added: [...findings(merged)].filter(f => !base.has(f)).map(f => JSON.parse(f)) };
}

export const cases = {
    'stale-instance': () => run('stale-instance',
        a => { set(a, 'main', 'opacity', 0.5); set(a, 'inst-start', 'opacity', 0.5); }, // A's tab recomputes the instances it has
        b => copy(b, 'inst-start')),
    'deleted-master': () => run('deleted-master',
        a => a.transact(() => { // master and every instance A knows of, on every page
            for (const page of a.getMap('pages').values()) {
                const map = page.get('nodes'), all = [...map.values()].map(n => Object.fromEntries(n.entries()));
                const ids = new Set(all.filter(n => n.id === 'main' || (n.isInstance && n.sourceId === 'main')).map(n => n.id));
                for (let grew = true; grew;) { grew = false; for (const n of all) if (ids.has(n.parentId) && !ids.has(n.id)) { ids.add(n.id); grew = true; } }
                ids.forEach(id => map.delete(id));
            }
        }, LOCAL),
        b => copy(b, 'inst-start')),
    'two-props': () => run('two-props',
        a => { const n = find(a, 'inst-start'); set(a, 'inst-start', 'behavior', { ...n.behavior, props: { ...n.behavior.props, label: 'From A' } }); set(a, 'inst-start-label', 'text', 'From A'); },
        b => { const n = find(b, 'inst-start'); const { iconPlacement, ...props } = n.behavior.props; set(b, 'inst-start', 'behavior', { ...n.behavior, props: { ...props, hasIcon: false } }); remove(b, ['inst-start-iconStart', 'inst-start-iconStart-ic-icon-check', 'inst-start-iconStart-ic-icon-check-path']); }),
};
// Control for 'two-props': the same edits, with each behavior prop as its own entry (`bp:<name>`) instead of one `behavior` value.
export function splitProps() {
    const a = toY(fixture()), node = doc => doc.getMap('pages').get(PAGE).get('nodes').get('inst-start');
    a.transact(() => { for (const [k, v] of Object.entries(node(a).get('behavior').props)) node(a).set(`bp:${k}`, v); });
    const b = fork(a);
    a.transact(() => node(a).set('bp:label', 'From A'), LOCAL);
    set(a, 'inst-start-label', 'text', 'From A');
    b.transact(() => { node(b).set('bp:hasIcon', false); node(b).delete('bp:iconPlacement'); }, LOCAL);
    remove(b, ['inst-start-iconStart', 'inst-start-iconStart-ic-icon-check', 'inst-start-iconStart-ic-icon-check-path']);
    sync(a, b);
    const merged = { ...fromY(a), assets: fixture().assets };
    for (const n of merged.pages.flatMap(p => p.nodes)) {
        const entries = Object.keys(n).filter(k => k.startsWith('bp:'));
        if (entries.length) n.behavior = { ...n.behavior, props: Object.fromEntries(entries.map(k => [k.slice(3), n[k]])) };
        entries.forEach(k => delete n[k]);
    }
    return { doc: toY(merged), problem: behaviorProblem(merged) };
}
export { find };
