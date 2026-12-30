// A template's stylesheet writes every variable for every combination of its modes (Variant x Color x Size x ...). Most variables follow one or two of them, so the
// published package writes each once per mode of those, with the other attributes named but not valued: the selector matches and weighs as before.

const RULE = /([^{}]+?) \{\n((?:  --[\w-]+: [^\n]*;\n)+)\}\n/g;
const SELECTOR = /^(\.[\w-]+)((?:\[data-[\w-]+="[^"\]]*"\]){2,})(.*)$/;

/** The rule's parts, or null when it is not a rule of a mode combination (those are kept as they are). `data-theme` is part of what follows the modes. */
function modeRule(selector, body) {
    const m = SELECTOR.exec(selector.trim());
    if (!m) return null;
    const [, root, attrs, rest] = m;
    const all = [...attrs.matchAll(/\[(data-[\w-]+)="([^"\]]*)"\]/g)];
    const dims = all.filter(a => a[1] !== 'data-theme');
    if (dims.length < 2) return null;
    const tail = all.filter(a => a[1] === 'data-theme').map(a => a[0]).join('') + rest;
    return { family: `${root} ${dims.map(a => a[1]).join(' ')}`, root, names: dims.map(a => a[1]), values: dims.map(a => a[2]), tail, decls: new Map([...body.matchAll(/  (--[\w-]+): ([^\n]*);\n/g)].map(d => [d[1], d[2]])) };
}

/** Sorts the tails so each comes after those a combination wrote before it. */
function inOrder(tails, sequences) {
    const after = new Map(tails.map(t => [t, new Set()]));
    for (const seq of sequences) for (let i = 1; i < seq.length; i++) after.get(seq[i]).add(seq[i - 1]);
    const done = new Set(), out = [];
    const visit = t => { if (done.has(t)) return; done.add(t); after.get(t).forEach(visit); out.push(t); };
    tails.forEach(visit);
    return out;
}

/** The subsets of `n` dimensions, the smallest first. */
const subsets = n => Array.from({ length: 2 ** n }, (_, mask) => [...Array(n).keys()].filter(i => mask & (1 << i))).sort((a, b) => a.length - b.length);

function compactFamily(rules) {
    const { root, names } = rules[0];
    const keyOf = values => values.join('\u0000');
    const combos = [...new Map(rules.map(r => [keyOf(r.values), r.values])).values()];
    const tails = new Map(), sequences = new Map();
    for (const r of rules) {
        const key = keyOf(r.values);
        const byCombo = tails.get(r.tail) ?? tails.set(r.tail, new Map()).get(r.tail);
        const own = byCombo.get(key) ?? byCombo.set(key, new Map()).get(key);
        for (const [name, value] of r.decls) own.set(name, value);
        const seq = sequences.get(key) ?? sequences.set(key, []).get(key);
        if (seq.at(-1) !== r.tail) seq.push(r.tail);
    }
    const sets = subsets(names.length);
    return inOrder([...tails.keys()], [...sequences.values()]).map(tail => {
        const byCombo = tails.get(tail);
        const selectors = new Map(); // selector → its declarations
        for (const name of new Set([...byCombo.values()].flatMap(d => [...d.keys()]))) {
            // The fewest dimensions whose modes alone say the value (or that there is none).
            for (const set of sets) {
                const seen = new Map();
                if (!combos.every(values => {
                    const at = keyOf(set.map(i => values[i])), value = byCombo.get(keyOf(values))?.get(name);
                    if (!seen.has(at)) seen.set(at, { value, values });
                    return seen.get(at).value === value;
                })) continue;
                for (const { value, values } of seen.values()) {
                    if (value === undefined) continue;
                    const selector = `${root}${names.map((n, i) => (set.includes(i) ? `[${n}="${values[i]}"]` : `[${n}]`)).join('')}${tail}`;
                    (selectors.get(selector) ?? selectors.set(selector, []).get(selector)).push(`  ${name}: ${value};\n`);
                }
                break;
            }
        }
        const bodies = new Map(); // declarations → the selectors that write them
        for (const [selector, lines] of selectors) { const body = lines.join(''); (bodies.get(body) ?? bodies.set(body, []).get(body)).push(selector); }
        return [...bodies].map(([body, list]) => `${list.join(', ')} {\n${body}}\n`).join('\n');
    }).join('\n');
}

/** @param {string} css a generated template stylesheet */
export function compactModeRules(css) {
    const families = new Map(), found = [];
    for (const m of css.matchAll(RULE)) {
        const rule = modeRule(m[1].replace(/^\s+/, ''), m[2]);
        if (!rule) continue;
        (families.get(rule.family) ?? families.set(rule.family, []).get(rule.family)).push(rule);
        found.push({ start: m.index + (m[1].length - m[1].replace(/^\s+/, '').length), end: m.index + m[0].length, family: rule.family });
    }
    let out = '', from = 0;
    const written = new Set();
    for (const f of found) {
        out += css.slice(from, f.start).replace(/^\n+$/, '');
        if (!written.has(f.family)) { written.add(f.family); out += compactFamily(families.get(f.family)) + '\n'; }
        from = f.end;
    }
    return out + css.slice(from);
}
