// A picker's export holds its value as antd's DatePicker and TimePicker do: the popup the host gives nothing for is the Calendar or the Time Panel (`dateField.default`),
// whose picks are written into the trigger. A Time Panel's export holds its time and draws its columns of Time Options (`timePanel`).
import { itemPartOf, followLines } from './keyed-export.js';

export function pickerExportOf(template, binding, variables, bindingOf, deps) {
    const slot = template.dateField?.default ? template.slots[0] : template.timePanel ? template.slots.find(s => s.numbered) : null;
    if (!slot) return null;
    const item = itemPartOf(template, binding, variables, bindingOf, deps, slot.id, { child: template.dateField?.default });
    if (!item) return null;
    const named = id => deps.slotPropsOf(template).find(s => s.slot.id === id)?.prop;
    const calendar = template.dateField?.default === 'antd-calendar';
    const placeholder = template.dateField && template.anatomy.find(a => a.id === template.dateField.text)?.defaultText;
    if (template.dateField) return { kind: 'field', calendar, placeholder, item, renamed: [named(slot.id)], prop: named(slot.id) };
    const columns = template.slots.filter(s => s.numbered).map(s => ({ slot: s, prop: named(s.id) }));
    const half = template.slots.find(s => s.box === template.timePanel.meridiem);
    return { kind: 'time', item, columns, half: half && { slot: half, prop: named(half.id) }, renamed: [...columns.map(c => c.prop), ...(half ? [named(half.id)] : [])] };
}

export const pickerImports = plan => [`import { ${plan.item.name} } from './${plan.item.name}';`];
export const pickerProps = plan => ['value', 'defaultValue', 'onChange', ...(plan.kind === 'field' ? ['placeholder', ...(plan.calendar ? ['disabledDate'] : [])] : [])];
/** The props of the type the picker adds that no other part of the export writes. */
export function pickerPropLines(plan, lines) {
    const has = start => lines.some(l => l.includes(start));
    return [...(has('  value?:') ? [] : ['  value?: string;']), '  defaultValue?: string;', ...(plan.kind === 'field' ? ['  placeholder?: string;', ...(plan.calendar ? ['  disabledDate?: (date: string) => boolean;'] : [])] : []), ...(has('  onChange?:') ? [] : ['  onChange?: (value: string) => void;'])];
}

export function pickerStateLines(plan, params) {
    const at = params.findIndex(x => x === 'value' || x.startsWith('value = '));
    if (at >= 0) params[at] = 'value: valueProp';
    else params.push('value: valueProp');
    for (const name of ['defaultValue', 'onChange']) if (!params.includes(name)) params.push(name);
    if (plan.placeholder !== undefined) params.push(`placeholder = ${JSON.stringify(plan.placeholder)}`);
    if (plan.calendar) params.push('disabledDate');
    return [
        "  const [innerValue, setInnerValue] = useState<string>(defaultValue ?? '');",
        '  const value = valueProp ?? innerValue;',
        '  const commit = (next: string) => { setInnerValue(next); onChange?.(next); };',
    ];
}

export function pickerItemLines(template, plan) {
    const { item } = plan;
    if (plan.kind === 'field') {
        const calendar = template.dateField.default === 'antd-calendar';
        const range = template.props.range ? 'range' : 'false';
        const picked = calendar
            ? `value={value.split(' – ')[0]} valueEnd={value.split(' – ')[1] ?? ''} year={Number(value.slice(0, 4)) || undefined} month={Number(value.slice(5, 7)) || undefined}${item.passed} disabledDate={disabledDate} onChange={(v: string, end?: string) => { commit(end ? \`\${v} – \${end}\` : v); if (!${range} || end) setOpen(false); }}`
            : `value={value}${item.passed} onChange={commit}`;
        return [`  const ${plan.prop} = ${plan.prop}Prop ?? <${item.name} ${picked} />;`];
    }
    const zero = c => (c.slot.numbered.zero ? `${c.slot.numbered.zero.when} && n === 0 ? '${c.slot.numbered.zero.label}' : ` : '');
    const sec = template.props.showSecond ? 'showSecond' : 'true', twelve = template.props.use12Hours ? 'use12Hours' : 'false';
    return [
        '  const parts = value.split(/[: ]/);',
        "  const half = value.endsWith('PM') ? 'PM' : 'AM';",
        `  const write = (next: string[], h: string) => commit(next.slice(0, ${sec} ? 3 : 2).join(':') + (${twelve} ? \` \${h}\` : ''));`,
        `  const filled = () => [0, 1, 2].map(k => parts[k] || (k === 0 && ${twelve} ? '12' : '00'));`,
        ...plan.columns.map((c, i) => `  const ${c.prop} = ${c.prop}Prop ?? Array.from({ length: ${c.slot.count} }, (_, i) => { const n = i * Number(${c.slot.numbered.step}); const text = ${zero(c)}String(n).padStart(${c.slot.numbered.pad ?? 1}, '0'); return <${item.name} key={text} label={text} value={text} selected={parts[${i}] === text}${item.passed} onClick={() => { const next = filled(); next[${i}] = text; write(next, half); }} />; });`),
        ...(plan.half ? [`  const ${plan.half.prop} = ${plan.half.prop}Prop ?? ['AM', 'PM'].map(h => <${item.name} key={h} label={h} value={h} selected={value !== '' && half === h}${item.passed} onClick={() => write(filled(), h)} />);`] : []),
    ];
}

export const pickerModuleLines = plan => followLines([plan.item]);
