// A Tree's export takes antd's `treeData`: each node is a Tree Node at the Level of its depth, drawn while the nodes above it are open. It holds the open, selected and
// checked keys as antd's Tree does. The template's `treeData` names the slot and the node's level and has-children props.
import { itemPartOf, followLines } from './keyed-export.js';

export function treeExportOf(template, binding, variables, bindingOf, deps) {
    const def = template.treeData;
    if (!def) return null;
    const item = itemPartOf(template, binding, variables, bindingOf, deps, def.slot);
    if (!item) return null;
    const node = deps.registry.get('antd-tree-node');
    const levels = variables.collections.find(c => c.id === bindingOf(node.id).variables?.[def.level])?.modes.map(m => m.id) ?? [];
    const check = itemPartOf(node, bindingOf(node.id), variables, bindingOf, deps, 'check', { child: 'checkbox', as: 'check' });
    const prop = deps.slotPropsOf(template).find(s => s.slot.id === def.slot).prop;
    return { def, item, levels, check, prop };
}

export const treeImports = plan => [...new Set([plan.item, plan.check].filter(Boolean).map(p => p.name))].map(n => `import { ${n} } from './${n}';`);
export const treeProps = () => ['treeData', 'selectedKeys', 'defaultSelectedKeys', 'onSelect', 'checkedKeys', 'defaultCheckedKeys', 'onCheck', 'expandedKeys', 'defaultExpandedKeys', 'defaultExpandAll', 'onExpand', 'loadData'];
export const treeRenamed = plan => [plan.prop];

export function treeTypeLines(name) {
    return [`export type ${name}Node = { key: string; title: ReactNode; icon?: ReactNode; disabled?: boolean; isLeaf?: boolean; checkable?: boolean; children?: ${name}Node[] };`, ''];
}

export function treePropLines(name) {
    return [
        `  treeData?: ${name}Node[];`,
        '  selectedKeys?: string[];', '  defaultSelectedKeys?: string[];', `  onSelect?: (keys: string[], info: { selected: boolean; node: ${name}Node }) => void;`,
        '  checkedKeys?: string[];', '  defaultCheckedKeys?: string[];', `  onCheck?: (keys: string[], info: { checked: boolean; node: ${name}Node }) => void;`,
        '  expandedKeys?: string[];', '  defaultExpandedKeys?: string[];', '  defaultExpandAll?: boolean;', `  onExpand?: (keys: string[], info: { expanded: boolean; node: ${name}Node }) => void;`,
        `  loadData?: (node: ${name}Node) => Promise<unknown>;`,
    ];
}

export function treeStateLines(plan, params) {
    params.push(...treeProps());
    return [
        '  const [selectedLocal, setSelectedLocal] = useState<string[]>(defaultSelectedKeys ?? []);',
        '  const [checkedLocal, setCheckedLocal] = useState<string[]>(defaultCheckedKeys ?? []);',
        '  const [expandedLocal, setExpandedLocal] = useState<string[] | null>(defaultExpandedKeys ?? null);',
    ];
}

export function treeItemLines(template, plan, name) {
    const has = prop => Boolean(template.props[prop]);
    const { item, levels, check, prop, def } = plan;
    const checkable = has('checkable') && check;
    return [
        `  const nodes: { node: ${name}Node; depth: number; above: string[] }[] = [];`,
        `  const walk = (list: ${name}Node[], depth: number, above: string[]) => { for (const node of list) { nodes.push({ node, depth, above }); walk(node.children ?? [], depth + 1, [...above, node.key]); } };`,
        '  walk(treeData ?? [], 0, []);',
        "  const parents = (n: " + name + "Node) => !!n.children?.length || (loadData !== undefined && n.isLeaf === false);",
        '  const open = expandedKeys ?? expandedLocal ?? (defaultExpandAll ? nodes.filter(x => parents(x.node)).map(x => x.node.key) : []);',
        '  const selected = selectedKeys ?? selectedLocal;',
        '  const checked = checkedKeys ?? checkedLocal;',
        `  const under = (n: ${name}Node): ${name}Node[] => (n.children ?? []).flatMap(c => [c, ...under(c)]);`,
        `  const strictly = ${has('checkStrictly') ? 'checkStrictly' : 'false'};`,
        // antd's conduct: a parent is checked while every child that takes a check is, mixed while some are.
        '  const all = new Set(checked);',
        '  const mixed = new Set<string>();',
        '  if (!strictly) for (const x of [...nodes].reverse()) {',
        '    const kids = (x.node.children ?? []).filter(c => !c.disabled && c.checkable !== false);',
        '    if (!kids.length) continue;',
        '    if (kids.every(c => all.has(c.key))) all.add(x.node.key); else { all.delete(x.node.key); if (kids.some(c => all.has(c.key) || mixed.has(c.key))) mixed.add(x.node.key); }',
        '  }',
        `  const fold = (n: ${name}Node, to: boolean) => { const next = to ? [...open, n.key] : open.filter(k => k !== n.key); setExpandedLocal(next); onExpand?.(next, { expanded: to, node: n }); if (to && !n.children?.length && n.isLeaf === false) loadData?.(n); };`,
        `  const select = (n: ${name}Node) => { const on = !selected.includes(n.key); const next = on ? (${has('multiple') ? 'multiple' : 'false'} ? [...selected, n.key] : [n.key]) : selected.filter(k => k !== n.key); setSelectedLocal(next); onSelect?.(next, { selected: on, node: n }); };`,
        ...(checkable ? [
            `  const tick = (n: ${name}Node) => {`,
            '    const on = !all.has(n.key);',
            '    const group = strictly ? [n] : [n, ...under(n)].filter(c => !c.disabled && c.checkable !== false);',
            '    const set = new Set(all);',
            '    for (const c of group) if (on) set.add(c.key); else set.delete(c.key);',
            // The parents follow their children again from the leaves up.
            '    if (!strictly) for (const x of [...nodes].reverse()) { const kids = (x.node.children ?? []).filter(c => !c.disabled && c.checkable !== false); if (kids.length) { if (kids.every(c => set.has(c.key))) set.add(x.node.key); else set.delete(x.node.key); } }',
            '    const next = nodes.map(x => x.node.key).filter(k => set.has(k));',
            '    setCheckedLocal(next); onCheck?.(next, { checked: on, node: n });',
            '  };',
        ] : []),
        `  const ${prop} = ${prop}Prop ?? (treeData ? nodes.filter(x => x.above.every(k => open.includes(k))).map(({ node, depth }) => (`,
        `    <${item.name} key={node.key} ${def.level}={${JSON.stringify(levels)}[Math.min(depth, ${levels.length - 1})]} label={node.title as string} ${def.parent}={parents(node)} collapsed={!open.includes(node.key)} onCollapsedChange={(c: boolean) => fold(node, !c)}`,
        `      selected={selected.includes(node.key)} disabled={node.disabled ?? ${has('disabled') ? 'disabled' : 'false'}}${has('showIcon') ? ' nodeIcon={node.icon}' : ''}${item.passed} onClick={(e) => { if (node.disabled || (e.target as Element).closest('input, label')) return; select(node); }}>`,
        ...(checkable ? [`      {checkable && node.checkable !== false ? <${check.name} label="" aria-label="Check" checked={all.has(node.key)} indeterminate={mixed.has(node.key)} disabled={node.disabled}${check.passed} onClick={() => { if (!node.disabled) tick(node); }} /> : null}`] : []),
        `    </${item.name}>`,
        '  )) : undefined);',
    ];
}

export const treeModuleLines = plan => followLines([plan.item, plan.check]);
