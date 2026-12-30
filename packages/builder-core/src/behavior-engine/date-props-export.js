// The antd props of Calendar, Date Picker and Time Picker the export alone takes (features of extra-props-export.js): cellRender, headerRender, showWeek,
// format, week and quarter, showTime, needConfirm, multiple, placement, showNow, disabledTime and RangePicker.

/** Module code: dates and times as text, and the ISO week. */
const STAMP = `function formatStamp(value: string, format: string): string {
  const d = /^(\\d{4})-(\\d\\d)(?:-(\\d\\d))?/.exec(value), t = /(\\d\\d):(\\d\\d)(?::(\\d\\d))?(?: ?([AP]M))?/.exec(value);
  const y = d ? Number(d[1]) : 1970, mo = d ? Number(d[2]) : 1, day = d && d[3] ? Number(d[3]) : 1;
  let h = t ? Number(t[1]) : 0;
  if (t?.[4]) h = (h % 12) + (t[4] === 'PM' ? 12 : 0);
  const two = (n: number) => String(n).padStart(2, '0'), month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mo - 1] ?? '';
  const tokens: Record<string, string> = { YYYY: String(y), YY: two(y % 100), MMMM: month, MMM: month.slice(0, 3), MM: two(mo), M: String(mo), DD: two(day), D: String(day), HH: two(h), H: String(h), hh: two(h % 12 || 12), h: String(h % 12 || 12), mm: t ? t[2] : '00', ss: t?.[3] ?? '00', A: h < 12 ? 'AM' : 'PM', a: h < 12 ? 'am' : 'pm' };
  return format.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|ss|A|a/g, m => tokens[m]);
}`;

const WEEK = `function weekOf(iso: string): { year: number; week: number } {
  const d = new Date(\`\${iso}T00:00:00Z\`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const year = d.getUTCFullYear();
  return { year, week: Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7) };
}
const weekText = (iso: string) => { const w = weekOf(iso); return \`\${w.year}-W\${String(w.week).padStart(2, '0')}\`; };
/** The seven days of a week written as 2026-W05. */
function weekDays(value: string): string[] {
  const m = /^(\\d{4})-W(\\d\\d)$/.exec(value);
  if (!m) return [];
  const first = new Date(Date.UTC(Number(m[1]), 0, 4));
  first.setUTCDate(first.getUTCDate() - (first.getUTCDay() || 7) + 1 + (Number(m[2]) - 1) * 7);
  return Array.from({ length: 7 }, (_, i) => new Date(first.getTime() + i * 86400000).toISOString().slice(0, 10));
}`;

const QUARTER = id => `function QuarterPanel({ value, onPick }: { value: string; onPick: (value: string) => void }) {
  const [year, setYear] = useState(Number(value.slice(0, 4)) || new Date().getFullYear());
  return (
    <div className="${id}-quarters">
      <div><button type="button" aria-label="Previous year" onClick={() => setYear(year - 1)}>«</button><b>{year}</b><button type="button" aria-label="Next year" onClick={() => setYear(year + 1)}>»</button></div>
      <div>{[1, 2, 3, 4].map(q => <button key={q} type="button" aria-pressed={value === \`\${year}-Q\${q}\`} onClick={() => onPick(\`\${year}-Q\${q}\`)}>Q{q}</button>)}</div>
    </div>
  );
}`;

/** Module lines go before the component. */
const before = (jsx, lines) => jsx.replace(/^export const /m, () => `${lines}\n\nexport const `);
const imports = (jsx, names) => jsx.replace(/^import \{ ([^}]*) \} from 'react';/m, (_, n) => `import { ${[...new Set([...n.split(', '), ...names])].join(', ')} } from 'react';`);
const stateBefore = (jsx, lines) => jsx.replace(/^( {2}const blocked = [^\n]*\n)/m, (_, line) => `${line}${lines.join('\n')}\n`);

export const DATE_FEATURES = [
    {
        on: t => !!t.element.cellExtra,
        params: ['extra'],
        lines: ['  /** Content under the date (antd cellRender). */', '  extra?: ReactNode;'],
        jsx: (t, out) => out.replace(/\n {4}<\/div>\n {2}\);\n\}\);/, `\n      {extra !== undefined && <div className="${t.id}-extra">{extra}</div>}\n    </div>\n  );\n});`),
        css: id => `.${id}:has(> .${id}-extra) {\n  flex-direction: column;\n}\n.${id}-extra {\n  font-size: var(--md-fontSizeXS);\n  line-height: 1.2;\n}\n`,
    },
    {
        on: t => !!t.element.calendarExtras,
        params: ['cellRender', 'headerRender', 'showWeek', 'values'],
        lines: [
            "  /** Content of a date (antd cellRender). */", "  cellRender?: (date: string, info: { type: 'date' | 'month' | 'year' }) => ReactNode;",
            "  /** Replaces the header. */", "  headerRender?: (info: { value: string; type: 'date' | 'month' | 'year'; onChange: (value: string) => void; onTypeChange: (type: 'date' | 'month' | 'year') => void }) => ReactNode;",
            '  showWeek?: boolean;', '  /** More than one chosen date. */', '  values?: string[];',
        ],
        jsx: (t, out) => {
            let next = out
                .replace(/\.map\(\(c: Cell\) => \(disabledDate\?\.\(c\.value\) \? \{ \.\.\.c, disabled: true \} : c\)\);/, ".map((c: Cell) => (disabledDate?.(c.value) ? { ...c, disabled: true } : c)).map((c: Cell) => (values ? { ...c, selected: values.includes(c.value) } : c));")
                .replace(/(\{cells\.slice\(r \* shape\.columns, \(r \+ 1\) \* shape\.columns\)\.map\(c => <\w+ key=\{c\.value\} )/, "{showWeek && type === 'date' && <span className=\"antd-calendar-week\">{C.isoWeek(cells[r * shape.columns].value)}</span>}\n      $1extra={cellRender?.(c.value, { type: type as 'date' | 'month' | 'year' })} ")
                .replace('      {...rest}\n    >\n', "      data-custom-header={headerRender ? '' : undefined}\n      data-show-week={showWeek && type === 'date' || undefined}\n      {...rest}\n    >\n      {headerRender?.({ value, type: type as 'date' | 'month' | 'year', onChange: (v: string) => { choose(v); panel({ year: Number(v.slice(0, 4)), month: Number(v.slice(5, 7)) || month, type }); }, onTypeChange: (to) => panel({ year, month, type: to }) })}\n");
            next = before(next, `/** The ISO week of a date. */\nconst isoWeekOf = (iso: string) => { const d = new Date(\`\${iso}T00:00:00Z\`); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); return Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7); };`);
            return next.replace('{C.isoWeek(cells[r * shape.columns].value)}', '{isoWeekOf(cells[r * shape.columns].value)}');
        },
        css: id => `.${id}[data-custom-header] > .${id}-header,\n.${id}[data-custom-header] > .${id}-selectHeader {\n  display: none;\n}\n.${id}-week {\n  flex: none;\n  width: 24px;\n  align-self: center;\n  text-align: center;\n  opacity: 0.45;\n  font-size: var(--md-fontSizeSM);\n}\n.${id}[data-show-week] .${id}-weekdays {\n  padding-inline-start: 24px;\n}\n`,
    },
    {
        on: t => !!t.element.dateExtras,
        params: ['format', 'showTime', 'needConfirm', 'multiple', 'placement', 'cellRender', 'showWeek'],
        lines: [
            '  /** How the value reads in the trigger: YYYY MM DD MMM D HH mm ss. */', '  format?: string;', '  /** A time beside the date; the value is then "YYYY-MM-DD HH:mm:ss". */', '  showTime?: boolean;',
            '  /** The pick waits for OK. */', '  needConfirm?: boolean;', '  /** Several dates, as "a, b". */', '  multiple?: boolean;', "  placement?: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight';",
            "  cellRender?: (date: string, info: { type: 'date' | 'month' | 'year' }) => ReactNode;", '  showWeek?: boolean;',
        ],
        jsx: (t, out) => {
            const id = t.id;
            let next = out
                .replace("picker?: 'date' | 'month' | 'year';", "picker?: 'date' | 'week' | 'month' | 'quarter' | 'year';")
                .replace(/const children = childrenProp \?\? (<Calendar .*?) onChange=\{\(v: string, end\?: string\) => \{ commit\(end \? `\$\{v\} – \$\{end\}` : v\); if \(!range \|\| end\) setOpen\(false\); \}\} \/>;/, (_, calendar) => [
                    'const shownValue = draft ?? value;',
                    "  const day = shownValue.split(', ').at(-1)!.split(' – ')[0].split(' ')[0];",
                    "  const settle = (next: string, done: boolean) => { if (needConfirm || showTime) { setDraft(next); return; } commit(next); if (done) setOpen(false); };",
                    "  const pickDay = (v: string, end?: string) => {",
                    "    if (picker === 'week') { settle(weekText(v), true); return; }",
                    "    if (multiple) { const list = shownValue ? shownValue.split(', ') : []; settle((list.includes(v) ? list.filter(x => x !== v) : [...list, v]).join(', '), false); return; }",
                    "    settle(end ? `${v} – ${end}` : showTime ? `${v} ${time}` : v, !range || !!end);",
                    '  };',
                    `  const calendar = ${calendar.replace(/value=\{value\.split\(' – '\)\[0\]\}/, "value={picker === 'week' ? weekDays(shownValue)[0] ?? '' : day}").replace(/valueEnd=\{value\.split\(' – '\)\[1\] \?\? ''\}/, "valueEnd={shownValue.split(' – ')[1] ?? ''}").replace(/year=\{Number\(value\.slice\(0, 4\)\) \|\| undefined\} month=\{Number\(value\.slice\(5, 7\)\) \|\| undefined\}/, "year={Number((picker === 'week' ? weekDays(shownValue)[0] ?? '' : day).slice(0, 4)) || undefined} month={Number((picker === 'week' ? weekDays(shownValue)[0] ?? '' : day).slice(5, 7)) || undefined}")} values={picker === 'week' ? weekDays(shownValue) : multiple ? (shownValue ? shownValue.split(', ') : []) : undefined} showWeek={showWeek || picker === 'week'} cellRender={cellRender} onChange={pickDay} />;`,
                    "  const children = childrenProp ?? (picker === 'quarter' ? <QuarterPanel value={shownValue} onPick={(q) => settle(q, true)} /> : calendar);",
                ].join('\n'))
                .replace('{value || placeholder}', "{value ? (format ? value.split(', ').map(v => v.split(' – ').map(one => (/Q\\d$/.test(one) ? one : formatStamp(weekDays(one)[0] ?? one, format))).join(' – ')).join(', ') : value) : placeholder}")
                .replace('      {...rest}\n    >\n', '      data-placement={placement}\n      {...rest}\n    >\n')
                .replace(/^( +)(\{renderExtraFooter && )/m, (_, pad, line) => [
                    `${pad}{showTime && <input type="time" step="1" className="${id}-time" aria-label="Time" value={time} onChange={(e) => { const at = e.target.value.length === 5 ? \`\${e.target.value}:00\` : e.target.value; setTime(at); if (day) setDraft(\`\${day} \${at}\`); }} />}`,
                    `${pad}{(needConfirm || showTime) && <button type="button" className="${id}-ok" disabled={draft === null} onClick={() => { if (draft !== null) commit(draft); setOpen(false); }}>OK</button>}`,
                    `${pad}${line}`,
                ].join('\n'));
            next = stateBefore(next, [
                '  const [draft, setDraft] = useState<string | null>(null);',
                "  const [time, setTime] = useState('00:00:00');",
            ]);
            next = next.replace(/^( {2}const open = [^\n]*\n)/m, '$1  useEffect(() => { if (!open) setDraft(null); }, [open]);\n');
            return imports(before(next, `${STAMP}\n${WEEK}\n${QUARTER(id)}`), ['useState', 'useEffect']);
        },
        css: id => `.${id}[data-placement$='Right'] > .${id}-popupBox {\n  left: auto;\n  right: 0;\n}\n.${id}[data-placement^='top'] > .${id}-popupBox {\n  top: auto;\n  bottom: 100%;\n}\n.${id}-popupBox:has(> .${id}-time, > .${id}-ok) {\n  flex-wrap: wrap;\n}\n.${id}-time,\n.${id}-ok {\n  margin: var(--md-space4) var(--md-space12);\n}\n.${id}-ok {\n  margin-inline-start: auto;\n}\n.${id}-quarters {\n  padding: var(--md-space8) var(--md-space12);\n  min-width: 240px;\n}\n.${id}-quarters > div {\n  display: flex;\n  justify-content: space-between;\n  gap: var(--md-space8);\n  padding: var(--md-space4) 0;\n}\n.${id}-quarters button {\n  border: 0;\n  background: none;\n  padding: var(--md-space4) var(--md-space12);\n  font: inherit;\n  cursor: pointer;\n}\n.${id}-quarters button[aria-pressed='true'] {\n  background: color-mix(in srgb, currentColor 10%, transparent);\n  border-radius: var(--md-borderRadiusSM);\n}\n`,
    },
    {
        on: t => !!t.element.disabledTime,
        params: ['disabledTime'],
        lines: ["  /** The hours, minutes and seconds that cannot be picked. */", '  disabledTime?: { disabledHours?: () => number[]; disabledMinutes?: (hour: number) => number[]; disabledSeconds?: (hour: number, minute: number) => number[] };'],
        jsx: (t, out) => ['hours', 'minutes', 'seconds'].reduce((s, unit, i) => s.replace(new RegExp(`(const ${unit}List = .*?<TimeOption key=\\{text\\} )`), `$1disabled={(disabledTime?.disabled${unit[0].toUpperCase()}${unit.slice(1)}?.(${['', 'Number(parts[0] || 0)', 'Number(parts[0] || 0), Number(parts[1] || 0)'][i]}) ?? []).includes(n)} `), out),
    },
    {
        on: t => !!t.element.timeExtras,
        params: ['showNow', 'disabledTime'],
        lines: ['  /** A button that picks the present moment. */', '  showNow?: boolean;', '  disabledTime?: { disabledHours?: () => number[]; disabledMinutes?: (hour: number) => number[]; disabledSeconds?: (hour: number, minute: number) => number[] };'],
        jsx: (t, out, name) => {
            const id = t.id;
            let next = out
                .replace("format?: 'HH:mm:ss' | 'HH:mm';", "format?: string;")
                .replace('showSecond={format === "HH:mm:ss"}', "showSecond={format.includes('ss')} disabledTime={disabledTime}")
                .replace('{value || placeholder}', "{value ? (format === 'HH:mm:ss' || format === 'HH:mm' ? value : formatStamp(value, format)) : placeholder}")
                .replace(/^( +)(\{renderExtraFooter && )/m, (_, pad, line) => `${pad}{showNow && <button type="button" className="${id}-now" onClick={() => { const now = new Date(), two = (n: number) => String(n).padStart(2, '0'), h = now.getHours(); commit(use12Hours ? \`\${two(h % 12 || 12)}:\${two(now.getMinutes())}\${format.includes('ss') ? \`:\${two(now.getSeconds())}\` : ''} \${h < 12 ? 'AM' : 'PM'}\` : \`\${two(h)}:\${two(now.getMinutes())}\${format.includes('ss') ? \`:\${two(now.getSeconds())}\` : ''}\`); setOpen(false); }}>Now</button>}\n${pad}${line}`);
            return before(next, STAMP);
        },
        after: true,
        tail: (t, name) => `/** antd's TimePicker.RangePicker: a start and an end. */
export function ${name}RangePicker({ value, defaultValue, onChange, placeholder, ...rest }: Omit<${name}Props, 'value' | 'defaultValue' | 'onChange' | 'placeholder'> & { value?: [string, string]; defaultValue?: [string, string]; onChange?: (value: [string, string]) => void; placeholder?: [string, string] }) {
  const [local, setLocal] = useState<[string, string]>(defaultValue ?? ['', '']);
  const range = value ?? local;
  const set = (at: 0 | 1, next: string) => { const to: [string, string] = at === 0 ? [next, range[1]] : [range[0], next]; setLocal(to); onChange?.(to); };
  return (
    <div className="${t.id}-range">
      <${name} {...rest} value={range[0]} placeholder={placeholder?.[0] ?? 'Start time'} onChange={(v) => set(0, v)} />
      <span aria-hidden="true">→</span>
      <${name} {...rest} value={range[1]} placeholder={placeholder?.[1] ?? 'End time'} onChange={(v) => set(1, v)} />
    </div>
  );
}
`,
        css: id => `.${id}-range {\n  display: inline-flex;\n  align-items: center;\n  gap: var(--md-space8);\n}\n.${id}-now {\n  border: 0;\n  background: none;\n  margin: var(--md-space4) var(--md-space12);\n  font: inherit;\n  cursor: pointer;\n  color: inherit;\n}\n.${id}-popupBox:has(> .${id}-now) {\n  flex-wrap: wrap;\n}\n`,
    },
];
