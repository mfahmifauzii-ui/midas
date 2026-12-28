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
    row.passed = row.passed.replace(/ selectable=\{[^}]*\}/g, '');
    // Data columns line up across the rows: each takes an equal share unless it says its width.
    row.passed = row.passed.replace('fixedLayout={fixedLayout}', 'fixedLayout={columns !== undefined || fixedLayout}');
    const loading = part(data.loading), empty = part(data.empty);
    const prop = id => deps.slotPropsOf(template).find(s => s.slot.id === id).prop;
    return { data, row, cell, check, pagination, loading, empty, head: prop(data.head), rows: prop(data.rows), pager: prop(data.pagination), loadingProp: prop(data.loading), emptyProp: prop(data.empty) };
}

const partsOf = plan => [plan.row, plan.cell, plan.check, plan.pagination, plan.loading, plan.empty].filter(Boolean);
export const tableImports = plan => [...new Set(partsOf(plan).map(p => p.name))].map(n => `import { ${n} } from './${n}';`);
export const tableProps = () => ['columns', 'dataSource', 'rowKey', 'rowSelection', 'onChange', 'loading'];
export const tableRenamed = plan => [plan.head, plan.rows, plan.pager, plan.loadingProp, plan.emptyProp];

export function tableTypeLines(name) {
    return [
        '/** A column of the data (antd\'s `columns`): `sorter` true compares the values themselves. */',
        `export type ${name}Column = { key?: string; dataIndex?: string; title?: ReactNode; width?: number | string; render?: (value: any, record: any, index: number) => ReactNode; sorter?: boolean | ((a: any, b: any) => number) };`,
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
        `  onChange?: (pagination: { current: number; pageSize: number }, filters: Record<string, never>, sorter: ${name}Sort) => void;`,
        '  loading?: boolean;',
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
        `  const keyOf = (record: any, i: number) => String((typeof rowKey === 'function' ? rowKey(record) : record?.[rowKey ?? 'key']) ?? i);`,
        `  const paging = ${paged};`,
        '  const pageSize = paging?.pageSize ?? 10;',
        `  const column = columns?.find((c, i) => (c.key ?? c.dataIndex ?? String(i)) === sort.columnKey);`,
        "  const compare = typeof column?.sorter === 'function' ? column.sorter : (a: any, b: any) => String(a?.[column?.dataIndex ?? ''] ?? '').localeCompare(String(b?.[column?.dataIndex ?? ''] ?? ''), undefined, { numeric: true });",
        "  const sorted = column && sort.order ? [...(dataSource ?? [])].sort((a, b) => (sort.order === 'ascend' ? 1 : -1) * compare(a, b)) : dataSource ?? [];",
        `  const total = paging?.total ?? sorted.length;`,
        `  const current = Math.min(paging?.current ?? pageLocal, Math.max(1, Math.ceil(total / pageSize)));`,
        `  const whole = ${pager}Prop === false || (paging === undefined && sorted.length <= pageSize) || sorted.length <= pageSize;`,
        '  const shown = whole ? sorted : sorted.slice((current - 1) * pageSize, current * pageSize);',
        '  const keys = rowSelection?.selectedRowKeys ?? keysLocal;',
        '  const select = (next: string[]) => { setKeysLocal(next); rowSelection?.onChange?.(next, (dataSource ?? []).filter((r, i) => next.includes(keyOf(r, i)))); };',
        `  const sortBy = (key: string) => { const next: ${name}Sort = sort.columnKey !== key ? { columnKey: key, order: 'ascend' } : sort.order === 'ascend' ? { columnKey: key, order: 'descend' } : {}; setSort(next); onChange?.({ current, pageSize }, {}, next); };`,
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
        '      onClick={header && c.sorter ? () => sortBy(key) : undefined}',
        `      style={c.width === undefined ? undefined : { width: c.width, flex: 'none' }}${cell.passed} />;`,
        '  };',
        `  const ${head} = ${head}Prop ?? (data ? <${row.name} header${row.passed}${picks ? ` select={rowSelection ? box(all, some, () => select(all ? keys.filter(k => !pageKeys.includes(k)) : [...new Set([...keys, ...pageKeys])]), 'Select all') : undefined} selectable={rowSelection !== undefined}` : ''} cells={columns.map((c, i) => cellOf(c, i, i === columns.length - 1, true, undefined, -1, false, false, false))} /> : undefined);`,
        `  const ${rows} = ${rows}Prop ?? (data ? shown.map((record, i) => { const key = pageKeys[i] as string, picked = keys.includes(key); return <${row.name} key={key}${row.passed} selected={picked} striped={${striped}} highlighted={${marked}}${picks ? ` selectable={rowSelection !== undefined} select={rowSelection ? box(picked, false, () => select(picked ? keys.filter(k => k !== key) : [...keys, key]), 'Select row') : undefined}` : ''} cells={columns.map((c, j) => cellOf(c, j, j === columns.length - 1, false, record, i, picked, ${striped}, ${marked}))} />; }) : undefined);`,
        ...(has('view') ? [
            "  const view = loading ? 'loading' : data && sorted.length === 0 ? 'empty' : viewProp;",
            `  const ${loadingProp} = ${loadingProp}Prop${loading ? ` ?? <${loading.name}${loading.passed} />` : ''};`,
            `  const ${emptyProp} = ${emptyProp}Prop${empty ? ` ?? <${empty.name}${empty.passed} />` : ''};`,
        ] : [`  const ${loadingProp} = ${loadingProp}Prop;`, `  const ${emptyProp} = ${emptyProp}Prop;`]),
        `  const ${pager} = paging === undefined && ${pager}Prop !== undefined ? ${pager}Prop as ReactNode : data && !whole ? <${pagination?.name ?? 'div'} total={total} pageSize={pageSize} current={current}${pagination?.passed ?? ''} onChange={(page: number) => { setPageLocal(page); onChange?.({ current: page, pageSize }, {}, sort); }} /> : undefined;`,
    ];
}

export const tableModuleLines = plan => followLines([...new Map(partsOf(plan).map(p => [p.id, p])).values()]);
