// A Calendar's React export as antd's Calendar: it holds its view (year, month, mode) and its value, draws its grid of Calendar Rows and Day Cells from the
// calendar rules (calendar-grid.js, embedded whole as calendarRuntime), the header a Calendar alone shows (a year Select, a month Select, a Month | Year Radio Group, a step
// under the Calendar's Size, or of its Size in fullscreen, as the slots' propagate maps say), and moves the view on its arrows and picks as Play does (calendar-play.js).
// It tells the host antd's way: onChange(value, end), onSelect(value, { source }), onPanelChange({ year, month }, mode). Without the row and cell bindings the host
// draws the grid (`rows`) and moves the view (onCalendar), as before a file holds those templates.

import { TEMPLATES } from './registry.js';
import { modeNamed } from './compose.js';

/** The state props the export holds itself: each prop's value is the start of a state of the same name. */
const HELD = ['year', 'month', 'type', 'value', 'valueEnd'];

/**
 * How the export draws a calendar, or null when it cannot (no `calendar`, or no binding of the row or the cell).
 * @param {any} template
 * @param {any} binding the calendar's own binding
 * @param {{ collections: any[] }} variables
 * @param {((templateId: string) => any) | undefined} bindingOf
 * @param {(template: any) => string} nameOf the component name of a template
 */
export function calendarExportOf(template, binding, variables, bindingOf, nameOf) {
    const cal = template.calendar;
    if (!cal || !bindingOf) return null;
    const slotOf = id => (template.slots ?? []).find(s => s.id === id);
    const rowTemplate = TEMPLATES.get(slotOf(cal.rows)?.seed?.[0]?.template);
    const cellTemplate = rowTemplate && TEMPLATES.get(rowTemplate.slots?.[0]?.seed?.[0]?.template);
    const rowBinding = rowTemplate && bindingOf(rowTemplate.id), cellBinding = cellTemplate && bindingOf(cellTemplate.id);
    if (!rowBinding || !cellBinding) return null;
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const modes = collectionOf(binding.variables?.size)?.modes ?? [];
    // Each Size mode of the calendar, by its name in another template's Size (through a map of names when one is given).
    const sizesOf = (own, map) => Object.fromEntries(modes.map(m => [m.id, modeNamed(collectionOf(own.variables?.size), map ? map[m.name] : m.name)?.id]));
    const control = key => {
        const slot = slotOf(cal[key]);
        const child = slot && TEMPLATES.get(slot.accepts?.[0]), own = child && bindingOf(child.id);
        if (!own) return null;
        const size = slot.propagate?.size;
        return { slot, name: nameOf(child), sizes: sizesOf(own, size?.map), full: sizesOf(own, size?.instead?.map ?? size?.map) };
    };
    // A row fills the grid across (the rows slot's fillCounter) and the cells share it (the cells' seed fill), as the canvas lays them out.
    const fills = slotOf(cal.rows).fillCounter === true, shares = rowTemplate.slots[0].seed[0].fill === true;
    return {
        row: { name: nameOf(rowTemplate), sizes: sizesOf(rowBinding), style: fills ? " style={{ alignSelf: 'stretch' }}" : '' },
        cell: { name: nameOf(cellTemplate), sizes: sizesOf(cellBinding), style: shares ? " style={{ flex: '1 1 0', minWidth: 0 }}" : '' },
        year: control('yearSelect'), month: control('monthSelect'), mode: control('modeSwitch'),
    };
}

/** The lines the component's body starts with: the held view and value, and what the arrows, the picks and the header do. */
function stateLines(plan) {
    return [
        '  const C: any = calendarRuntime();',
        // antd's validRange: the two dates the calendar offers between.
        '  if (validRange) [minDate, maxDate] = validRange;',
        '  const [view, setView] = useState<{ year: number; month: number; type: string }>({ year: yearProp, month: monthProp, type: typeProp });',
        '  useEffect(() => { setView({ year: yearProp, month: monthProp, type: typeProp }); }, [yearProp, monthProp, typeProp]);',
        '  const { year, month, type } = view;',
        "  const [chosen, setChosen] = useState({ value: valueProp || defaultValue || '', end: valueEndProp });",
        // A value the host changes later is the calendar's; the first render keeps the default.
        '  const mounted = useRef(false);',
        '  useEffect(() => { if (mounted.current) setChosen({ value: valueProp, end: valueEndProp }); mounted.current = true; }, [valueProp, valueEndProp]);',
        '  const { value, end: valueEnd } = chosen;',
        '  const title = C.calendarTitle(type, year, month);',
        "  const panel = (next: { year: number; month: number; type: string }) => { setView(next); onPanelChange?.({ year: next.year, month: next.month }, next.type as 'date' | 'month' | 'year'); };",
        "  const choose = (start: string, end = '') => { setChosen({ value: start, end }); if (end) onChange?.(start, end); else onChange?.(start); };",
        // antd's Calendar: a date the header moves keeps its day where the new month has it.
        "  const moveTo = (y: number, m: number, source: 'year' | 'month') => { const v = C.inMonth(value, y, m); if (v) { choose(v); onSelect?.(v, { source }); } panel({ year: y, month: m, type }); };",
        "  const move = (action: 'prev' | 'next' | 'superPrev' | 'superNext' | 'view' | 'today') => {",
        "    if (action === 'today') { const now = new Date(), iso = C.isoOf(now.getFullYear(), now.getMonth() + 1, now.getDate()); choose(iso); onSelect?.(iso, { source: 'date' }); panel({ year: now.getFullYear(), month: now.getMonth() + 1, type }); return; }",
        "    if (action === 'view') { panel({ year, month, type: type === 'date' ? 'month' : 'year' }); return; }",
        "    const step = action === 'next' || action === 'superNext' ? 1 : -1;",
        "    panel({ ...(action.startsWith('super') ? C.calendarSuperStep(type, year, month, step) : C.calendarStep(type, year, month, step)), type });",
        '  };',
        '  type Cell = { label: string; value: string; outside: boolean; selected: boolean; today: boolean; disabled: boolean; inRange: boolean; rangeStart: boolean; rangeEnd: boolean };',
        // A day is the value (or an end of a range); a month or a year goes back down a view, unless it is the view the calendar picks in, or the calendar is alone.
        '  const pick = (c: Cell) => {',
        '    if (c.disabled) return;',
        "    if (type === 'date') {",
        "      if (range) { const again = !value || !!valueEnd || c.value < value; choose(again ? c.value : value, again ? '' : c.value); onSelect?.(c.value, { source: 'date' }); return; }",
        "      choose(c.value); onSelect?.(c.value, { source: 'date' });",
        '      if (alone && c.outside) panel({ year: Number(c.value.slice(0, 4)), month: Number(c.value.slice(5, 7)), type });',
        '      return;',
        '    }',
        "    if (type === picker) { choose(c.value); onSelect?.(c.value, { source: type === 'month' ? 'month' : 'year' }); return; }",
        "    if (type === 'month') {",
        '      const y = Number(c.value.slice(0, 4)), m = Number(c.value.slice(5, 7));',
        "      if (alone) { moveTo(y, m, 'month'); return; }",
        "      panel({ year: y, month: m, type: 'date' });",
        '      return;',
        '    }',
        "    panel({ year: Number(c.value), month, type: 'month' });",
        '  };',
        ...(plan.year ? ["  const pickYear = (v: string | string[] | null) => { const y = Number(v), months = C.monthChoices(y, month, minDate, maxDate).values; moveTo(y, months.includes(month) || !months.length ? month : month < months[0] ? months[0] : months[months.length - 1], 'year'); };"] : []),
    ];
}

/** The grid: a Calendar Row of the view's columns per row, each cell a Day Cell of the rules' cell. */
function rowLines(plan) {
    const { row, cell } = plan;
    return [
        '  const cells: Cell[] = C.calendarCells(type, { year, month, value, end: valueEnd, today, min: minDate, max: maxDate, maxDays: maxRangeDays ?? undefined }).map((c: Cell) => (disabledDate?.(c.value) ? { ...c, disabled: true } : c));',
        '  const shape = C.VIEW_SHAPE[type];',
        '  const calendarRows = Array.from({ length: shape.rows }, (_, r) => (',
        `    <${row.name} key={r} columns={shape.columns} wide={type !== 'date'} full={fullView} size={ROW_SIZES[size ?? ""]}${row.style}>`,
        `      {cells.slice(r * shape.columns, (r + 1) * shape.columns).map(c => <${cell.name} key={c.value} label={c.label} value={c.value} selected={c.selected} today={c.today} outside={c.outside} disabled={c.disabled} inRange={c.inRange} rangeStart={c.rangeStart} rangeEnd={c.rangeEnd} wide={type !== 'date'} full={fullView} size={CELL_SIZES[size ?? ""]}${cell.style} onClick={() => pick(c)} />)}`,
        `    </${row.name}>`,
        '  ));',
    ];
}

/** The size tables: the row's and the cell's Size by the calendar's, each control's in the mini card and in fullscreen. */
function tableLines(plan) {
    const table = (name, sizes) => `const ${name}: Record<string, string | undefined> = ${JSON.stringify(sizes)};`;
    return [
        table('ROW_SIZES', plan.row.sizes), table('CELL_SIZES', plan.cell.sizes),
        ...['year', 'month', 'mode'].filter(k => plan[k]).flatMap(k => [table(`${k.toUpperCase()}_SIZES`, plan[k].sizes), table(`${k.toUpperCase()}_FULL_SIZES`, plan[k].full)]),
    ];
}

/** The header control a slot draws when the host gives none: its options, its choice and what a pick does. */
function controlJsx(template, plan, key) {
    const c = plan[key];
    const size = `size={(fullView ? ${key.toUpperCase()}_FULL_SIZES : ${key.toUpperCase()}_SIZES)[size ?? ""]}`;
    // antd's yearControlWidth and monthControlWidth: the Calendar's own width tokens.
    const width = token => `style={{ width: 'var(--${template.id}-${token})' }}`;
    if (key === 'year') return `{${c.slot.id} ?? <${c.name} options={C.yearChoices(year, minDate, maxDate).values.map((y: number) => ({ value: String(y), label: String(y) }))} value={String(year)} onChange={pickYear} ${size} ${width('year-width')} />}`;
    if (key === 'month') return `{${c.slot.id} ?? <${c.name} options={C.monthChoices(year, month, minDate, maxDate).values.map((m: number) => ({ value: String(m), label: C.MONTHS[m - 1] as string }))} value={String(month)} onChange={(v) => moveTo(year, Number(v), 'month')} ${size} ${width('month-width')} />}`;
    return `{${c.slot.id} ?? <${c.name} optionType="button" options={C.CALENDAR_MODES.map((m: { type: string; label: string }) => ({ value: m.type, label: m.label }))} value={type} onChange={(v) => { if (v) panel({ year, month, type: v }); }} ${size} />}`;
}

/**
 * The calendar's export, holding its view and value: the generated component with its view props made states, its arrows moving the view, its grid drawn and its header
 * controls drawn where the host gives none.
 * @param {string} jsx the generated component
 * @param {any} template
 * @param {ReturnType<typeof calendarExportOf>} plan
 * @returns {string}
 */
export function calendarExportJsx(jsx, template, plan) {
    const name = /export const (\w+) = forwardRef/.exec(jsx)?.[1];
    let out = jsx.replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useEffect', 'useRef'])].join(', ')} } from 'react';`);
    const controls = ['year', 'month', 'mode'].filter(k => plan[k]);
    const imports = [plan.row.name, plan.cell.name, ...new Set(controls.map(k => plan[k].name))].map(n => `import { ${n} } from './${n}';`);
    out = out.replace(`import './${name}.css';`, [`import './${name}.css';`, ...imports, "import { calendarRuntime } from './calendarRuntime';", ...tableLines(plan)].join('\n'));
    // antd's events in place of the arrows' report.
    out = out.replace("  onCalendar?: (action: 'prev' | 'next' | 'superPrev' | 'superNext' | 'view' | 'today') => void;", [
        '  defaultValue?: string;',
        '  disabledDate?: (date: string) => boolean;',
        '  validRange?: [string, string];',
        '  onChange?: (value: string, end?: string) => void;',
        "  onSelect?: (value: string, info: { source: 'year' | 'month' | 'date' }) => void;",
        "  onPanelChange?: (view: { year: number; month: number }, mode: 'date' | 'month' | 'year') => void;",
    ].join('\n'));
    // The host's type drops the DOM's own events the calendar replaces.
    out = out.replace(/(Omit<HTMLAttributes<\w+(?:\['\w+'\])?>, )/, "$1'defaultValue' | 'onChange' | 'onSelect' | ");
    // The view props start states of their own names; the title follows the view.
    const signature = new RegExp(`(function ${name}\\(\\{)([^\\n]*)(\\}, ref\\) \\{)`);
    out = out.replace(signature, (_, open, params, close) => {
        let list = params;
        for (const prop of [...HELD, 'title']) list = list.replace(new RegExp(`(^|, )${prop} = `), `$1${prop}: ${prop}Prop = `);
        list = list.replace(/(^|, )onCalendar(?=,|$)/, '$1defaultValue, disabledDate, validRange, onChange, onSelect, onPanelChange');
        return `${open}${list}${close}`;
    });
    out = out.replace(/^( {2}const blocked = [^\n]*\n)/m, `$1${stateLines(plan).join('\n')}\n`);
    out = out.replace(/^( {2}return \(\n {4}<)/m, `${rowLines(plan).join('\n')}\n$1`);
    out = out.replaceAll(/onCalendar\?\.\(("[a-zA-Z]+")\)/g, 'move($1)');
    out = out.replace(/\{(rows|placed\(rows, [^\n]*?\}\)\)) \?\? \(<>\s*<\/>\)\}/, '{$1 ?? calendarRows}');
    for (const key of controls) out = out.replace(`{${plan[key].slot.id}}`, controlJsx(template, plan, key));
    return out;
}
