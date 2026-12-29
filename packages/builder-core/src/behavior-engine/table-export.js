// A Table's export takes antd's data: `columns` and `dataSource` draw the header row and the body rows from the Table Row and Table Cell components, a sorter sorts by a
// click on its header, `rowSelection` puts a Checkbox before each row and `pagination` shows one page at a time. Without `columns` the host gives the rows, as before.
// The template's `data` names its slots (head, rows, pagination, loading, empty).
import { itemPartOf, followLines } from './keyed-export.js';

export function tableExportOf(template, binding, variables, bindingOf, deps) {
    const data = template.data;
    if (!data || !bindingOf) return null;
    const slot = id => template.slots.find(s => s.id === id);
    // Every part follows the Table's own Size: the maps are from the Table's modes to the part's.
    const part = (slotId, def) => itemPartOf(template, binding, variables, bindingOf, deps, slotId, def);
    const row = part(data.rows);
    const follow = (child, as) => part(data.rows, { child, as, followOnly: true });
    const cell = follow('antd-table-cell', 'cell');
    if (!row || !cell) return null;
    const check = follow('checkbox', 'check'), pagination = part(data.pagination);
    // The table sets these itself.
    row.passed = row.passed.replace(/ selectable=\{[^}]*\}/g, '').replace('expandable={expandable}', 'expandable={canExpand}');
    // Data columns line up across the rows: each takes an equal share unless it says its width.
    row.passed = row.passed.replace('fixedLayout={fixedLayout}', 'fixedLayout={columns !== undefined || fixedLayout}');
    const loading = part(data.loading), empty = part(data.empty);
    const prop = id => deps.slotPropsOf(template).find(s => s.slot.id === id).prop;
    return { data, row, cell, check, pagination, loading, empty, head: prop(data.head), rows: prop(data.rows), pager: prop(data.pagination), loadingProp: prop(data.loading), emptyProp: prop(data.empty) };
}

const partsOf = plan => [plan.row, plan.cell, plan.check, plan.pagination, plan.loading, plan.empty].filter(Boolean);
export const tableImports = plan => [...new Set(partsOf(plan).map(p => p.name))].map(n => `import { ${n} } from './${n}';`);
export const tableProps = () => ['columns', 'dataSource', 'rowKey', 'rowSelection', 'onChange', 'loading'];
/** `expandable` is the Table's own prop widened; its type line is the data one. */
export const tableWidens = template => (template.props.expandable ? ['expandable'] : []);
export const tableRenamed = plan => [plan.head, plan.rows, plan.pager, plan.loadingProp, plan.emptyProp];

export function tableTypeLines(name) {
    return [
        '/** A column of the data (antd\'s `columns`): `sorter` true compares the values themselves. */',
        `export type ${name}Column = { key?: string; dataIndex?: string; title?: ReactNode; width?: number | string; render?: (value: any, record: any, index: number) => ReactNode; sorter?: boolean | ((a: any, b: any) => number); filters?: { text: ReactNode; value: string }[]; onFilter?: (value: string, record: any) => boolean };`,
        `export type ${name}Expandable = { expandedRowRender: (record: any, index: number) => ReactNode; rowExpandable?: (record: any) => boolean; defaultExpandedRowKeys?: string[]; onExpand?: (expanded: boolean, record: any) => void };`,
        `export type ${name}Sort = { columnKey?: string; order?: 'ascend' | 'descend' };`,
        '',
    ];
}

export function tablePropLines(name) {
    return [
        `  columns?: ${name}Column[];`,
        '  dataSource?: any[];',
        "  /** The field (default `key`) or function that names a record. */",
        '  rowKey?: string | ((record: any) => string);',
        '  rowSelection?: { selectedRowKeys?: string[]; onChange?: (keys: string[], records: any[]) => void };',
        `  onChange?: (pagination: { current: number; pageSize: number }, filters: Record<string, string[]>, sorter: ${name}Sort) => void;`,
        '  loading?: boolean;',
        "  /** A row's own content under it (antd's expandable); true alone only draws the expand column. */",
        `  expandable?: boolean | ${name}Expandable;`,
    ];
}

/** The pagination prop: antd's object, `false` for none, or an element of the host's own. */
export const tablePaginationType = 'ReactNode | { current?: number; pageSize?: number; total?: number } | false';

export function tableStateLines(plan, params, name) {
    params.push(...tableProps());
    const at = params.findIndex(x => x.startsWith('view = '));
    if (at >= 0) params[at] = `view: viewProp = ${params[at].slice(7)}`;
    return [
        `  const [sort, setSort] = useState<${name}Sort>({});`,
        '  const [pageLocal, setPageLocal] = useState(1);',
        '  const [keysLocal, setKeysLocal] = useState<string[]>([]);',
        '  const [applied, setApplied] = useState<Record<string, string[]>>({});',
        '  const [draft, setDraft] = useState<Record<string, string[]>>({});',
    ];
}

export function tableItemLines(template, plan, name) {
    const { row, cell, check, pagination, loading, empty, head, rows, pager, loadingProp, emptyProp } = plan;
    const has = prop => Boolean(template.props[prop]);
    const paged = `(typeof ${pager}Prop === 'object' && ${pager}Prop !== null && !isValidElement(${pager}Prop) ? ${pager}Prop : undefined) as { current?: number; pageSize?: number; total?: number } | undefined`;
    const striped = has('striped') ? 'striped && i % 2 === 1' : 'false';
    const marked = has('highlightRows') ? 'i < highlightRows' : 'false';
    const picks = has('selectable') && check;
    return [
        `  const data = columns !== undefined;`,
        ...(has('expandable') ? ["  const expanding = typeof expandable === 'object' ? expandable : undefined;", '  const canExpand = !!expandable;'] : []),
        `  const keyOf = (record: any, i: number) => String((typeof rowKey === 'function' ? rowKey(record) : record?.[rowKey ?? 'key']) ?? i);`,
        `  const paging = ${paged};`,
        '  const pageSize = paging?.pageSize ?? 10;',
        `  const column = columns?.find((c, i) => (c.key ?? c.dataIndex ?? String(i)) === sort.columnKey);`,
        "  const compare = typeof column?.sorter === 'function' ? column.sorter : (a: any, b: any) => String(a?.[column?.dataIndex ?? ''] ?? '').localeCompare(String(b?.[column?.dataIndex ?? ''] ?? ''), undefined, { numeric: true });",
        "  const passes = (record: any) => (columns ?? []).every((c, i) => { const chosen = applied[c.key ?? c.dataIndex ?? String(i)] ?? []; return !chosen.length || chosen.some(v => (c.onFilter ?? ((value: string, r: any) => String(r?.[c.dataIndex ?? '']) === value))(v, record)); });",
        '  const filtered = (dataSource ?? []).filter(passes);',
        "  const sorted = column && sort.order ? [...filtered].sort((a, b) => (sort.order === 'ascend' ? 1 : -1) * compare(a, b)) : filtered;",
        `  const total = paging?.total ?? sorted.length;`,
        `  const current = Math.min(paging?.current ?? pageLocal, Math.max(1, Math.ceil(total / pageSize)));`,
        `  const whole = ${pager}Prop === false || (paging === undefined && sorted.length <= pageSize) || sorted.length <= pageSize;`,
        '  const shown = whole ? sorted : sorted.slice((current - 1) * pageSize, current * pageSize);',
        '  const keys = rowSelection?.selectedRowKeys ?? keysLocal;',
        '  const select = (next: string[]) => { setKeysLocal(next); rowSelection?.onChange?.(next, (dataSource ?? []).filter((r, i) => next.includes(keyOf(r, i)))); };',
        `  const sortBy = (key: string) => { const next: ${name}Sort = sort.columnKey !== key ? { columnKey: key, order: 'ascend' } : sort.order === 'ascend' ? { columnKey: key, order: 'descend' } : {}; setSort(next); onChange?.({ current, pageSize }, applied, next); };`,
        '  const filterBy = (key: string, chosen: string[]) => { const next = { ...applied, [key]: chosen }; setApplied(next); setDraft(next); setPageLocal(1); onChange?.({ current: 1, pageSize }, next, sort); };',
        '  const pageKeys = shown.map((r) => keyOf(r, (dataSource ?? []).indexOf(r)));',
        '  const all = pageKeys.length > 0 && pageKeys.every(k => keys.includes(k));',
        '  const some = !all && pageKeys.some(k => keys.includes(k));',
        ...(picks ? [`  const box = (checked: boolean, mixed: boolean, toggle: () => void, label: string) => <${cell.name} selection lastCell check={<${check.name} label="" aria-label={label} checked={checked} indeterminate={mixed}${check.passed} onClick={toggle} />}${cell.passed} />;`] : []),
        `  const cellOf = (c: ${name}Column, i: number, last: boolean, header: boolean, record: any, at: number, selected: boolean, stripe: boolean, mark: boolean) => {`,
        "    const key = c.key ?? c.dataIndex ?? String(i);",
        '    const value = c.dataIndex === undefined ? record : record?.[c.dataIndex];',
        '    const drawn = header ? c.title : c.render ? c.render(value, record, at) : value;',
        "    const text = typeof drawn === 'string' || typeof drawn === 'number' || drawn === undefined || drawn === null;",
        `    return <${cell.name} key={key} header={header} lastCell={last} label={text ? String(drawn ?? '') : ''} hasContent={!text} content={text ? undefined : drawn as ReactNode} selected={selected} striped={stripe} highlighted={mark} sortable={header && !!c.sorter}${has('plainHeader') ? ' plainHeader={header && plainHeader}' : ''}`,
        "      data-sort={header && sort.columnKey === key && sort.order ? (sort.order === 'ascend' ? 'asc' : 'desc') : undefined}",
        "      onClick={header && c.sorter ? (e) => { if (!(e.target as Element).closest('[class*=-filterBox], [class*=-filterPanelBox]')) sortBy(key); } : undefined}",
        `      filterable={header && !!c.filters} filtered={header && (applied[key]?.length ?? 0) > 0}`,
        `      filters={header && c.filters ? c.filters.map(f => <${check ? check.name : 'span'} key={f.value} label={f.text as string}${check ? check.passed : ''} checked={(draft[key] ?? []).includes(f.value)} onClick={() => setDraft(d => ({ ...d, [key]: (d[key] ?? []).includes(f.value) ? (d[key] ?? []).filter(v => v !== f.value) : [...(d[key] ?? []), f.value] }))} />) : undefined}`,
        `      filterReset={header && c.filters ? <button type="button">Reset</button> : undefined} filterOk={header && c.filters ? <button type="button">OK</button> : undefined}`,
        `      onFilterReset={() => filterBy(key, [])} onFilterConfirm={() => filterBy(key, draft[key] ?? [])}`,
        `      style={c.width === undefined ? undefined : { width: c.width, flex: 'none' }}${cell.passed} />;`,
        '  };',
        `  const ${head} = ${head}Prop ?? (data ? <${row.name} header style={{ alignSelf: 'stretch' }}${has('expandable') ? ' data-no-expand={canExpand || undefined}' : ''}${row.passed}${picks ? ` select={rowSelection ? box(all, some, () => select(all ? keys.filter(k => !pageKeys.includes(k)) : [...new Set([...keys, ...pageKeys])]), 'Select all') : undefined} selectable={rowSelection !== undefined}` : ''} cells={columns.map((c, i) => cellOf(c, i, i === columns.length - 1, true, undefined, -1, false, false, false))} /> : undefined);`,
        `  const ${rows} = ${rows}Prop ?? (data ? shown.map((record, i) => { const key = pageKeys[i] as string, picked = keys.includes(key); return <${row.name} key={key} style={{ alignSelf: 'stretch' }}${row.passed}${has('expandable') ? " {...(expanding ? { expanded: expanding.defaultExpandedRowKeys?.includes(key), expandedContent: expanding.expandedRowRender(record, i), expander: <span aria-hidden=\"true\">\u203a</span>, onExpand: (open: boolean) => expanding.onExpand?.(open, record), 'data-no-expand': expanding.rowExpandable?.(record) === false || undefined } : {})}" : ''} selected={picked} striped={${striped}} highlighted={${marked}}${picks ? ` selectable={rowSelection !== undefined} select={rowSelection ? box(picked, false, () => select(picked ? keys.filter(k => k !== key) : [...keys, key]), 'Select row') : undefined}` : ''} cells={columns.map((c, j) => cellOf(c, j, j === columns.length - 1, false, record, i, picked, ${striped}, ${marked}))} />; }) : undefined);`,
        ...(has('view') ? [
            "  const view = loading ? 'loading' : data && sorted.length === 0 ? 'empty' : viewProp;",
            `  const ${loadingProp} = ${loadingProp}Prop${loading ? ` ?? <${loading.name}${loading.passed} />` : ''};`,
            `  const ${emptyProp} = ${emptyProp}Prop${empty ? ` ?? <${empty.name}${empty.passed} />` : ''};`,
        ] : [`  const ${loadingProp} = ${loadingProp}Prop;`, `  const ${emptyProp} = ${emptyProp}Prop;`]),
        `  const ${pager} = paging === undefined && ${pager}Prop !== undefined ? ${pager}Prop as ReactNode : data && !whole ? <${pagination?.name ?? 'div'} total={total} pageSize={pageSize} current={current}${pagination?.passed ?? ''} onChange={(page: number) => { setPageLocal(page); onChange?.({ current: page, pageSize }, applied, sort); }} /> : undefined;`,
    ];
}

export const tableModuleLines = plan => followLines([...new Map(partsOf(plan).map(p => [p.id, p])).values()]);
