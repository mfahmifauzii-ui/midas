// A container whose items the export also takes as data (antd's `items`): a Tabs', a Collapse's, a Menu's. The template declares it (`keyed`): which slot, the names of the
// held keys and their events, and what each item takes. The host may still give the elements themselves; data is told apart from them by its `key`.

/**
 * @typedef {{ slot: string, value: string, initial: string, change: string, shape: 'one' | 'list' | 'either', many?: { unless: string }, first?: boolean, events?: string[],
 *   on: string, open?: string, info?: boolean, guard?: string, fields: string[], body?: boolean, icon?: boolean, last?: string, nested?: { template: string, slot: string, level: string }, group?: { template: string, label: string }, divider?: string, panes?: { slot: string } }} KeyedDef
 */

const VALUE_TYPES = { one: 'string', list: 'string[]', either: 'string | string[]' };

/**
 * What the export needs to draw the items from data: the item components and, for each variable prop an item follows, the owner's mode id mapped to the item's by name.
 * Null without the item's binding (the export then takes the elements only).
 */
export function keyedOf(template, binding, variables, bindingOf, { registry, componentNameOf, modeNamed, slotPropsOf }) {
    const def = template.keyed;
    if (!def) return null;
    const partOf = slotId => itemPartOf(template, binding, variables, bindingOf, { registry, componentNameOf, modeNamed }, slotId, def);
    const items = partOf(def.slot);
    if (!items) return null;
    const panes = def.panes ? partOf(def.panes.slot) : null;
    if (def.panes && !panes) return null;
    let nested = null;
    if (def.nested) {
        const child = registry.get(def.nested.template), own = bindingOf?.(child.id);
        // A sub menu takes what the items take, by its own mode ids.
        if (own) nested = { ...itemPartOf(template, binding, variables, bindingOf, { registry, componentNameOf, modeNamed }, def.slot, { ...def, child: child.id, as: 'nested' }), prop: slotPropsOf(child).find(s => s.slot.id === def.nested.slot).prop };
    }
    // antd's `type: 'group'` and `type: 'divider'` entries, drawn while the file has their components.
    const extra = (id, as) => (nested && id && bindingOf?.(id) ? itemPartOf(template, binding, variables, bindingOf, { registry, componentNameOf, modeNamed }, def.slot, { ...def, child: id, as }) : null);
    let group = extra(def.group?.template, 'group');
    if (group) group = { ...group, prop: slotPropsOf(registry.get(def.group.template))[0].prop };
    const divider = extra(def.divider, 'divider');
    // The names the component's own props give the slots (`children` for a single slot).
    const propOf = id => slotPropsOf(template).find(s => s.slot.id === id).prop;
    return { def, items, panes, nested, group, divider, prop: propOf(def.slot), panesProp: def.panes ? propOf(def.panes.slot) : null };
}

/**
 * The item component of a slot and what its owner passes on to it: the literal props the slot propagates, and each variable prop it follows as the owner's mode id mapped to
 * the item's by name. Null without the item's binding.
 */
export function itemPartOf(template, binding, variables, bindingOf, { registry, componentNameOf, modeNamed }, slotId, def = {}) {
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const slot = template.slots.find(s => s.id === slotId), child = registry.get(def.child ?? slot.accepts[0]), own = bindingOf?.(child.id);
    if (!own) return null;
    const passed = [];
    const maps = {};
    const follow = (to, from, names) => {
        const mine = collectionOf(binding.variables?.[from]), theirs = collectionOf(own.variables?.[to]);
        if (!mine || !theirs) return;
        maps[to] = Object.fromEntries(mine.modes.map(m => [m.id, modeNamed(theirs, names?.[m.name.toLowerCase()] ?? m.name)?.id]));
        passed.push(` ${to}={FOLLOW_${def.as ?? slotId}.${to}[${from} ?? ""]}`);
    };
    for (const [to, from] of Object.entries(slot.seed?.[0]?.follow ?? {})) follow(to, from);
    for (const [key, spec] of Object.entries(def.followOnly ? {} : slot.propagate ?? {})) {
        if (spec.only && !spec.only.includes(child.id)) continue;
        const from = typeof spec === 'string' ? key : spec.from ?? key, to = typeof spec === 'string' ? spec : spec.prop;
        // A constant the owner always says (a picker's Calendar is embedded).
        if (spec.value !== undefined) { if (child.props[spec.prop] && !(spec.prop in maps)) passed.push(` ${spec.prop}={${JSON.stringify(spec.value)}}`); continue; }
        const source = template.props[from];
        if (!source || !child.props[to] || to in maps || (def.icon && to === 'hasIcon')) continue;
        if (source.source === 'variable') {
            if (typeof spec === 'string' || spec.map !== undefined) follow(to, from, spec.map);
            else if (spec.is !== undefined) { const mode = modeNamed(collectionOf(binding.variables?.[from]), spec.is); if (mode) passed.push(` ${to}={${from} === ${JSON.stringify(mode.id)}}`); }
            continue;
        }
        if (typeof spec === 'string') passed.push(` ${to}={${from}}`);
        else if (spec.is !== undefined) passed.push(` ${to}={${from} === ${JSON.stringify(spec.is)}}`);
        else if (spec.map !== undefined) passed.push(` ${to}={(${JSON.stringify(spec.map)} as Record<string, ${child.props[to].type === 'boolean' ? 'boolean' : child.props[to].options ? child.props[to].options.map(o => `'${o}'`).join(' | ') : 'string'}>)[String(${from})]}`);
    }
    return { id: def.as ?? slotId, name: componentNameOf(child), passed: passed.join(''), maps };
}

/** The mode maps of the item parts, as module constants. */
export const followLines = parts => parts.filter(p => p && Object.keys(p.maps).length).map(p => `const FOLLOW_${p.id}: Record<string, Record<string, string | undefined>> = ${JSON.stringify(p.maps)};`);

export const keyedImports = keyed => [keyed.items, keyed.panes, keyed.nested, keyed.group, keyed.divider].filter(Boolean).map(p => `import { ${p.name} } from './${p.name}';`);

export const keyedProps = keyed => [...(keyed.prop === 'items' ? [] : ['items']), ...(keyed.def.static ? [] : [keyed.def.value, keyed.def.initial, keyed.def.change]), ...(keyed.def.events ?? [])];

/** A field of a data item: the item's prop and, when antd names it otherwise (`label:title`), the data's key. */
const fieldOf = field => { const [prop, data = prop] = field.split(':'); return { prop, data }; };

/** The type of one data item and the props the component takes for the keys. */
export function keyedTypeLines(keyed, name) {
    const { def } = keyed, fields = ['key: string', ...def.fields.map(fieldOf).map(({ data }) => `${data}?: ${data === 'disabled' || data === 'danger' ? 'boolean' : 'string'}`), ...(def.icon ? ['icon?: ReactNode'] : []), ...(def.group || def.divider ? [`type?: ${[def.group && "'group'", def.divider && "'divider'"].filter(Boolean).join(' | ')}`] : []), ...(def.body || def.panes ? ['children?: ReactNode'] : []), ...(def.nested ? [`children?: ${name}Entry[]`] : [])];
    return [`export type ${name}Entry = { ${fields.join('; ')} };`];
}

export function keyedPropLines(keyed, name) {
    const { def } = keyed, value = VALUE_TYPES[def.shape], out = def.shape === 'one' ? 'string' : 'string[]';
    return [
        ...(keyed.prop === 'items' ? [] : [`  items?: ${name}Entry[];`]),
        ...(def.static ? [] : [`  ${def.value}?: ${value};`, `  ${def.initial}?: ${value};`, `  ${def.change}?: (${def.info ? 'info: { key: string; selectedKeys: string[] }' : `keys: ${out}`}) => void;`]),
        ...(def.events ?? []).map(e => `  ${e}?: (info: { key: string }) => void;`),
    ];
}

/** The lines that hold the chosen keys and draw the items of data, under the names the slots' JSX reads. */
export function keyedLines(keyed, name) {
    const { def, items, panes, nested, group, divider } = keyed;
    const list = `(x: ${VALUE_TYPES[def.shape]} | undefined) => (x === undefined ? undefined : ([] as string[]).concat(x))`;
    const many = def.many ? `!${def.many.unless}` : 'false';
    const itemProps = (o, extra) => [
        `key={${o}.key}`,
        ...def.fields.map(fieldOf).map(({ prop, data }) => `${prop}={${o}.${data}}`),
        ...(def.icon ? [`hasIcon={!!${o}.icon}`, `icon={${o}.icon}`] : []),
        def.open ? `${def.on}={chosen.includes(${o}.key)} ${def.open}={(open: boolean) => choose(${o}.key, open)}`
            : `${def.on}={chosen.includes(${o}.key)} onClick={(e) => { e.stopPropagation(); if (!${o}.disabled) press(${o}.key); }}`,
        ...extra,
    ].join(' ');
    // A static list (a Breadcrumb) holds no keys: its data is drawn as it is.
    if (def.static) {
        const data = keyed.prop === 'items' ? `${keyed.prop}Prop` : 'items';
        const fields = def.fields.map(fieldOf).map(({ prop, data: key }) => `${prop}={o.${key}}`).join(' ');
        const last = def.last ? ` ${def.last}={i === data.length - 1}` : '';
        return [`  const data = dataOf<${name}Entry>(${data});`, `  const ${keyed.prop} = data ? data.map((o, i) => <${items.name} key={o.key} ${fields}${last}${items.passed} />) : ${keyed.prop}Prop as ReactNode;`];
    }
    const lines = [];
    // antd names the data `items` whatever the slot's own prop is (`children` for a single slot).
    const own = keyed.prop === 'items' ? `${keyed.prop}Prop` : 'items';
    const data = `${keyed.prop}Prop`;
    lines.push(`  const keysOf = ${list};`);
    lines.push(`  const [innerKeys, setInnerKeys] = useState<string[] | undefined>(() => keysOf(${def.initial}));`);
    lines.push(`  const data = dataOf<${name}Entry>(${own});`);
    lines.push(`  const chosen = keysOf(${def.value}) ?? innerKeys ?? ${def.first ? 'data?.filter(o => !o.disabled).slice(0, 1).map(o => o.key) ?? []' : '[]'};`);
    lines.push(`  const choose = (key: string, on: boolean) => { const next = on ? (${many} ? [...chosen.filter(k => k !== key), key] : [key]) : chosen.filter(k => k !== key); setInnerKeys(next); ${def.change}?.(${def.info ? '{ key, selectedKeys: next }' : def.shape === 'one' ? 'next[0]' : 'next'}); };`);
    if (!def.open) {
        const events = (def.events ?? []).map(e => ` ${e}?.({ key });`).join('');
        const guard = def.guard ? `${def.guard} && ` : '';
        lines.push(`  const press = (key: string) => {${events} if (${guard}!chosen.includes(key)) choose(key, true); };`);
    }
    const passed = items.passed;
    if (def.nested && nested) {
        const sub = def.nested;
        // Under a sub menu that floats (vertical, horizontal or collapsed), antd's items stand in a vertical panel and none is collapsed.
        const deeper = text => text.replaceAll('String(mode)', "String(depth > 1 && (mode !== 'inline' || inlineCollapsed) ? 'vertical' : mode)").replaceAll('String(inlineCollapsed)', 'String(depth === 1 && inlineCollapsed)');
        const level = `${sub.level}={String(Math.min(depth, 3)) as '1' | '2' | '3'}`;
        const ofDivider = divider ? `o.type === 'divider' ? <${divider.name} key={o.key}${divider.passed} />\n    : ` : '';
        const ofGroup = group ? `o.type === 'group' ? <${group.name} key={o.key} ${def.group.label}={o.label} ${level}${deeper(group.passed)} ${group.prop}={draw(o.children ?? [], depth)} />\n    : ` : '';
        lines.push(`  const draw = (list: ${name}Entry[], depth: number): ReactNode => list.map(o => ${ofDivider}${ofGroup}o.children?.length`);
        lines.push(`    ? <${nested.name} key={o.key} label={o.label} ${sub.level}={String(Math.min(depth, 3)) as '1' | '2' | '3'}${deeper(nested.passed)} ${nested.prop}={draw(o.children, depth + 1)} />`);
        lines.push(`    : <${items.name} ${itemProps('o', [`${sub.level}={String(Math.min(depth, 3)) as '1' | '2' | '3'}`])}${deeper(passed)} />);`);
        lines.push(`  const ${keyed.prop} = data ? draw(data, 1) : ${data} as ReactNode;`);
    } else {
        const last = def.last ? [`${def.last}={i === data.length - 1}`] : [];
        const body = def.body ? `>{o.children}</${items.name}>` : ' />';
        lines.push(`  const ${keyed.prop} = data ? data.map((o, i) => <${items.name} ${itemProps('o', last)}${passed}${body}) : ${data} as ReactNode;`);
    }
    if (panes) lines.push(`  const ${keyed.panesProp} = data ? data.map(o => <${panes.name} key={o.key}${panes.passed} style={chosen.includes(o.key) ? undefined : { display: 'none' }}>{o.children}</${panes.name}>) : ${keyed.panesProp}Prop;`);
    return lines;
}

/** The module-level lines: the mode maps and how data is told from elements. */
export function keyedModuleLines(keyed) {
    return [
        ...followLines([keyed.items, keyed.panes, keyed.nested, keyed.group, keyed.divider]),
        '',
        'function dataOf<T>(x: unknown): T[] | undefined {',
        "  return Array.isArray(x) && x.length > 0 && x.every(o => o !== null && typeof o === 'object' && !isValidElement(o) && 'key' in o) ? (x as T[]) : undefined;",
        '}',
    ];
}

export const keyedRenames = keyed => [keyed.prop, ...(keyed.panesProp ? [keyed.panesProp] : [])];

