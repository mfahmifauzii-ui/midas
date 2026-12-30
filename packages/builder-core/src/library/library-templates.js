// A published master of a behaviour template (Generate Design System) is not a drawing: it is published as the component "Generate code" writes,
// with every prop of its template, its states, its interaction and its own stylesheet.
import { compactModeRules } from './compact-css.js';
import { componentNameOf, generateComponent } from '../behavior-engine/codegen.js';
import { TEMPLATES } from '../behavior-engine/registry.js';
import { DESIGN_SYSTEM_PAGES } from '../behavior-engine/design-system-pages.js';
import { SCENARIOS, SCENE_STARTS, SCENES } from './sample-scenes.js';
import { kebabCase } from './screen.js';

/**
 * The export names a mode by its id. In a package a consumer writes `size="lg"` and `data-theme="dark"`, so each mode takes its name as its id,
 * in the Variables and in the nodes that choose one, before the code is written.
 */
function namedModes(comps, variables) {
    const ids = new Map(); // collection id → old mode id → name
    const collections = (variables.collections || []).map(c => {
        const taken = new Set();
        const map = new Map(c.modes.map(m => {
            const base = kebabCase(String(m.name)) || m.id;
            let id = base;
            for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
            taken.add(id);
            return [m.id, id];
        }));
        ids.set(c.id, map);
        return { ...c, modes: c.modes.map(m => ({ ...m, id: map.get(m.id) })) };
    });
    const renamed = (obj, map) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [map.get(k) ?? k, v]));
    const items = (variables.items || []).map(i => ({ ...i, values: renamed(i.values, ids.get(i.collectionId) ?? new Map()) }));
    const node = n => (n.varModes ? { ...n, varModes: Object.fromEntries(Object.entries(n.varModes).map(([c, m]) => [c, ids.get(c)?.get(m) ?? m])) } : n);
    return { variables: { ...variables, collections, items }, comps: comps.map(c => ({ ...c, nodes: c.nodes.map(node) })) };
}

/** A selector list cut at its own commas, not at those inside `:is()` and `:has()`. */
function selectorsOf(list) {
    const out = [''];
    let depth = 0;
    for (const c of list) {
        depth += c === '(' ? 1 : c === ')' ? -1 : 0;
        if (c === ',' && !depth) out.push('');
        else out[out.length - 1] += c;
    }
    return out.map(one => one.trim());
}

/**
 * The export reads the theme from the component's own `theme` prop. In a package, `data-theme` on any ancestor switches it too,
 * as it switches the tokens.
 */
export const themedByAncestor = css => css.replace(/^([ \t]*)(\S[^{}\n]*\[data-theme="[\w-]+"\][^{}\n]*?) \{$/gm, (rule, indent, selector) => {
    const under = selectorsOf(selector).flatMap(one => {
        const theme = /\[data-theme="[\w-]+"\]/.exec(one)?.[0];
        return theme ? [`${theme} ${one.replace(theme, '')}`] : [];
    });
    return `${indent}${[selector, ...under].join(', ')} {`;
});

/** The props of a template as the docs and the README show them; `def` is read from the component's own signature. */
function propsOf(template, source) {
    const defs = new Map();
    const signature = /forwardRef<[^(]*\(function \w+\(\{(.*)\}, ref\)/.exec(source)?.[1] ?? '';
    for (const [, name, value] of signature.matchAll(/(?:^|, )\s*(\w+) = ("(?:[^"\\]|\\.)*"|true|false|-?[\d.]+)(?=,|\s*$)/g)) defs.set(name, JSON.parse(value));
    const props = [];
    for (const [name, def] of Object.entries(template.props)) {
        if (def.derived || !new RegExp(`^\\s+${name}\\?:`, 'm').test(source)) continue;
        const options = def.source === 'variable' ? def.modes : def.type === 'enum' ? def.options : null;
        const type = options ? 'enum' : ['boolean', 'string', 'number', 'text'].includes(def.type) ? (def.type === 'text' ? 'string' : def.type) : null;
        if (!type) continue;
        props.push({ name, type, label: def.label, values: options ? Object.fromEntries(options.map(o => [o, o])) : undefined, def: defs.get(name) ?? (def.source === 'variable' ? def.defaultMode ?? def.modes[0] : def.default ?? undefined) });
    }
    return props;
}

const THREE = [['one', 'First'], ['two', 'Second'], ['three', 'Third']];
const choices = THREE.map(([value, label]) => ({ value, label }));
const panels = THREE.map(([key, label]) => ({ key, label, children: `Content of the ${label.toLowerCase()} one` }));
const tree = [{ value: 'fruit', key: 'fruit', title: 'Fruit', children: [{ value: 'apple', key: 'apple', title: 'Apple' }, { value: 'mango', key: 'mango', title: 'Mango' }] }, { value: 'vegetable', key: 'vegetable', title: 'Vegetable' }];

/** What a component drawn from data needs to show anything: its data props, per component where the shape is its own. */
const SAMPLES = {
    options: { Cascader: [{ value: 'fruit', label: 'Fruit', children: [{ value: 'apple', label: 'Apple' }, { value: 'mango', label: 'Mango' }] }, { value: 'vegetable', label: 'Vegetable' }], default: choices },
    items: {
        Tabs: panels, Collapse: panels,
        Menu: THREE.map(([key, label]) => ({ key, label })),
        Anchor: THREE.map(([key, title]) => ({ key, title, href: `#${key}` })),
        Breadcrumb: [{ key: 'home', title: 'Home' }, { key: 'library', title: 'Library' }, { key: 'data', title: 'Data' }],
        Descriptions: [{ label: 'Name', children: 'Ada' }, { label: 'City', children: 'Bandung' }, { label: 'Role', children: 'Designer' }],
    },
    treeData: { default: tree },
    columns: { default: [{ title: 'Name', dataIndex: 'name' }, { title: 'City', dataIndex: 'city' }, { title: 'Age', dataIndex: 'age' }] },
    dataSource: { default: [{ key: 1, name: 'Ada', city: 'Bandung', age: 31 }, { key: 2, name: 'Grace', city: 'Jakarta', age: 28 }, { key: 3, name: 'Alan', city: 'Surabaya', age: 40 }] },
};
const CONTAINERS = new Set(['Card', 'Dialog', 'Content', 'Footer', 'Space', 'Flex', 'Row', 'Col', 'TabPane', 'CollapsePanel']);

/** Elements in a sample are written `{ $: 'ExportName', ...props }`; the docs preview makes them. */
const el = ($, props) => ({ $, ...props });
const titles = (component, prop, extra = {}) => THREE.map(([, text]) => el(component, { [prop]: text, ...extra }));
const picture = fill => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" fill="${fill}"/></svg>`)}`;
const button = el('Button', { label: 'Button' });
// An icon the library does not hold draws nothing.
const searchIcon = el('SearchIcon');
/** What a component holding others starts with, per component. */
const CONTENT = {
    List: { items: titles('ListItem', 'title', { description: 'Description' }) },
    Timeline: { items: titles('TimelineItem', 'title') },
    Steps: { children: titles('Step', 'title').map((s, i) => ({ ...s, number: String(i + 1), status: i ? 'wait' : 'process', first: !i, last: i === 2 })) },
    Leaderboard: { children: [['Ada', '1,240', '1'], ['Grace', '980', '2'], ['Alan', '760', '3']].map(([name, value, rank]) => el('LeaderboardEntry', { name, value, rank })) },
    Badge: { children: el('Avatar', { shape: 'square' }) },
    AvatarGroup: { children: ['A', 'B', 'C', 'D'].map(label => el('Avatar', { label })) },
    ImageGroup: { children: ['#91caff', '#b7eb8f', '#ffd591'].map(fill => el('Image', { src: picture(fill), width: 120, height: 80 })) },
    SearchField: { children: [el('Input', {}), el('IconButton', { icon: searchIcon })] },
    CalendarRow: { children: ['1', '2', '3', '4', '5', '6', '7'].map(label => el('DayCell', { label })) },
    TableRow: { cells: titles('TableCell', 'label') },
    Upload: { trigger: el('Button', { label: 'Upload' }) },
    Image: { src: picture('#91caff') },
    PickerPresets: { children: ['Today', 'Yesterday', 'Last 7 days'].map(label => el('PickerPreset', { label })) },
    IconButton: { icon: searchIcon },
    ...SCENES,
};

/** Values a component starts with in the docs, where its own defaults show nothing. The control still changes them. */
const STARTS = {
    Badge: { count: 5, hasChildren: true },
    Input: { placeholder: 'Input' }, InputNumber: { placeholder: 'Number' }, Autocomplete: { placeholder: 'Search' },
    Descriptions: { column: 2 },
    ...SCENE_STARTS,
};

/** A scene without the components this library did not publish (at any depth); nothing left is no sample. An icon the library does not hold draws nothing. */
function publishedOnly(v, published) {
    if (Array.isArray(v)) {
        const kept = v.map(x => publishedOnly(x, published)).filter(x => x !== undefined);
        return kept.length || !v.length ? kept : undefined;
    }
    if (!v || typeof v !== 'object') return v;
    if (v.$ && !published.has(v.$) && !v.$.endsWith('Icon')) return undefined;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, publishedOnly(x, published)]).filter(([, x]) => x !== undefined));
}

/** @returns {{ name: string, type: 'node', demo: unknown }[]} */
export function sampleDataOf(name, source, published = new Set()) {
    const has = prop => new RegExp(`^\\s+${prop}\\?:`, 'm').test(source);
    const out = Object.entries(SAMPLES).flatMap(([prop, by]) => {
        const demo = by[name] ?? by.default;
        return demo && has(prop) ? [{ name: prop, type: 'node', demo }] : [];
    });
    for (const [prop, sample] of Object.entries(CONTENT[name] ?? {})) {
        const demo = has(prop) ? publishedOnly(sample, published) : undefined;
        if (demo !== undefined) out.push({ name: prop, type: typeof demo === 'string' ? 'string' : 'node', demo });
    }
    if (CONTAINERS.has(name) && has('children') && !out.some(s => s.name === 'children')) out.push({ name: 'children', type: 'node', demo: 'Content' });
    return out;
}

/** The named cases of a component, without what the library did not publish. */
export function examplesOf(name, published = new Set()) {
    return (SCENARIOS[name] ?? []).flatMap(({ title, text, props }) => {
        const kept = publishedOnly(props, published);
        return kept ? [{ title, text, props: kept }] : [];
    });
}

/** The custom properties a component's stylesheet declares and draws with: what a project may override. */
function tokensOf(template, css = '') {
    const declared = new Set([...css.matchAll(/^\s*(--[\w-]+):/gm)].map(m => m[1]));
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]))].filter(n => declared.has(n));
    return names.length ? { root: template.id, names } : undefined;
}

/** The group of related components a template is in (the Design System's pages), and its place among all of them. */
function groupOf(template) {
    const page = DESIGN_SYSTEM_PAGES.findIndex(([, ids]) => ids.includes(template.id));
    return page < 0 ? undefined : { name: DESIGN_SYSTEM_PAGES[page][0], order: page * 100 + DESIGN_SYSTEM_PAGES[page][1].indexOf(template.id) };
}

/** The declaration of a component file: its imports and types, and each component it exports. */
function declarationOf(source) {
    const head = source.slice(0, source.search(/^(export )?const \w+ = |^(export )?function /m)).replace(/^import \{[^}]*\} from '\.\/[^']*';\n/gm, '');
    const names = [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
    return `${head}${names.map(n => `export declare const ${n}: (props: any) => any;`).join('\n')}\n`;
}

/**
 * The template masters among the published components, as code. A component whose template needs another template that was not published
 * is left to the drawn code, with an issue saying which.
 * @param {{ id: string, name: string, nodes: any[] }[]} comps
 * @param {object} variables
 */
export function templateComponents(published, publishedVariables) {
    const { comps, variables } = namedModes(published, publishedVariables);
    const masters = new Map(); // template id → { comp, template, root }
    for (const comp of comps) {
        const root = comp.nodes.find(n => n.id === comp.id);
        const template = TEMPLATES.get(root?.behavior?.templateId);
        if (template && !masters.has(template.id)) masters.set(template.id, { comp, template, root });
    }
    const built = new Map(), issues = [];
    for (const { comp, template, root } of masters.values()) {
        const kids = new Map();
        for (const n of comp.nodes) if (n.parentId) (kids.get(n.parentId) || kids.set(n.parentId, []).get(n.parentId)).push(n);
        const name = componentNameOf(template);
        try {
            const out = generateComponent(template, root.behavior, variables, name, root, id => kids.get(id) || [], { themes: true, composed: id => masters.get(id)?.root.behavior });
            if (!out.files) { issues.push({ component: comp.name, message: out.problems.map(p => p.message ?? p.reason ?? String(p)).join('; ') }); continue; }
            built.set(comp.id, { name, comp, template, files: out.files });
        }
        catch (e) { issues.push({ component: comp.name, message: e.message }); }
    }
    // Drop what imports a component that is not there, until nothing more drops.
    for (let again = true; again;) {
        again = false;
        const there = new Set([...built.values()].flatMap(b => Object.keys(b.files).map(f => f.replace(/\.tsx?$/, ''))));
        for (const [key, b] of built) {
            const missing = Object.entries(b.files).filter(([f]) => /\.tsx?$/.test(f)).flatMap(([, code]) => [...code.matchAll(/from '\.\/([\w-]+)'/g)].map(m => m[1])).find(n => !there.has(n));
            if (missing) { issues.push({ component: b.comp.name, message: `It uses ${missing}, which is not published: publish it too.` }); built.delete(key); again = true; }
        }
    }
    const files = {}, css = [], components = new Map();
    for (const [key, b] of built) {
        for (const [file, text] of Object.entries(b.files)) {
            if (file.endsWith('.css')) { css.push(themedByAncestor(compactModeRules(text))); continue; }
            files[`src/templates/${file}`] = text.replace(/^import '\.\/[\w-]+\.css';\n/gm, '');
        }
        const source = b.files[`${b.name}.tsx`];
        files[`dist/templates/${b.name}.d.ts`] = declarationOf(source);
        const published = new Set([...built.values()].map(x => x.name));
        const samples = sampleDataOf(b.name, source, published);
        components.set(key, { exportName: b.name, group: groupOf(b.template), examples: examplesOf(b.name, published), tokens: tokensOf(b.template, b.files[`${b.name}.css`]), exports: [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]), props: [...propsOf(b.template, source).filter(p => !samples.some(s => s.name === p.name)).map(p => (STARTS[b.name]?.[p.name] === undefined ? p : { ...p, start: STARTS[b.name][p.name] })), ...samples] });
    }
    return { components, files, css: css.join('\n'), issues };
}
