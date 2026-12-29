// A box whose items the export draws itself when the host gives none: a Rate's stars (the slot's `fillBy`, with `halfBy` and `listBy`) and a Pagination's page numbers (the
// slot's `window`). The component holds the value or the page until the host gives it, as antd's Rate and Pagination do.
import { itemPartOf, followLines } from './keyed-export.js';

export function countedOf(template, binding, variables, bindingOf, deps) {
    const slot = (template.slots ?? []).find(s => s.fillBy !== undefined || s.window !== undefined);
    if (!slot) return null;
    const item = itemPartOf(template, binding, variables, bindingOf, deps, slot.id);
    if (!item) return null;
    const prop = deps.slotPropsOf(template).find(s => s.slot.id === slot.id).prop;
    // A Pagination's size changer (the slot that says its choices): a Select the export fills and holds the page size for.
    const changer = template.slots.find(s => s.choices !== undefined);
    const part = changer && itemPartOf(template, binding, variables, bindingOf, deps, changer.id);
    const sizer = part ? { ...part, slot: changer, prop: deps.slotPropsOf(template).find(s => s.slot.id === changer.id).prop } : null;
    return { slot, item, prop, sizer };
}

const isPage = counted => counted.slot.window !== undefined;

export const countedImports = counted => [counted.item, counted.sizer].filter(Boolean).map(p => `import { ${p.name} } from './${p.name}';`);

export const countedProps = counted => (isPage(counted) ? ['current', 'defaultCurrent', 'onChange', ...(counted.sizer ? ['defaultPageSize', 'onShowSizeChange'] : [])] : ['defaultValue', 'onHoverChange']);

/** The prop the component holds, which the host's type drops or keeps. */
export const countedHeld = counted => (isPage(counted) ? counted.slot.window.page : null);

export function countedPropLines(counted) {
    if (isPage(counted)) return ['  current?: number;', '  defaultCurrent?: number;', '  onChange?: (page: number, pageSize: number) => void;', ...(counted.sizer ? ['  defaultPageSize?: number;', '  onShowSizeChange?: (current: number, pageSize: number) => void;'] : [])];
    return ['  defaultValue?: number;', '  onHoverChange?: (value: number | undefined) => void;'];
}

/** Takes the held prop out of the destructured params; returns the lines that hold it (before anything reads it). */
export function countedStateLines(counted, params) {
    const name = isPage(counted) ? counted.slot.window.page : counted.slot.fillBy.value;
    const at = params.findIndex(x => x === name || x.startsWith(`${name} = `));
    const initial = params[at].slice(params[at].indexOf(' = ') + 3);
    if (isPage(counted)) {
        params[at] = 'current';
        params.push('defaultCurrent', 'onChange');
        const size = [];
        if (counted.sizer) {
            const of = counted.sizer.slot.choices.selected, i = params.findIndex(x => x === of || x.startsWith(`${of} = `));
            const start = params[i].slice(params[i].indexOf(' = ') + 3);
            params[i] = `${of}: ${of}Prop`;
            params.push('defaultPageSize', 'onShowSizeChange');
            size.push(`  const [innerSize, setInnerSize] = useState<number>(defaultPageSize ?? ${start});`, `  const ${of} = ${of}Prop ?? innerSize;`);
        }
        return [...size, `  const [innerPage, setInnerPage] = useState<number>(defaultCurrent ?? ${initial});`, `  const ${name} = current ?? innerPage;`];
    }
    params[at] = `${name}: valueProp`;
    params.push('defaultValue', 'onHoverChange', ...(params.includes('onChange') ? [] : ['onChange']));
    return [
        `  const [innerValue, setInnerValue] = useState<number>(defaultValue ?? ${initial});`,
        `  const ${name} = valueProp ?? innerValue;`,
        '  const [hover, setHover] = useState<number | null>(null);',
        '  const pick = (next: number) => { setInnerValue(next); onChange?.(next); };',
    ];
}

/** The lines that draw the items, after the derived values (a page count) are known. */
export function countedItemLines(template, counted) {
    const { slot, item, prop } = counted, disabled = template.props.disabled ? 'disabled' : 'false';
    if (isPage(counted)) {
        const page = slot.window.page, count = slot.count;
        const sizer = counted.sizer;
        const changer = [];
        if (sizer) {
            const { from, format, selected } = sizer.slot.choices, [before, after] = format.split('{n}');
            changer.push(
                `  const resize = (size: number) => { const last = Math.max(1, Math.ceil((Number(total) || 0) / size)), to = Math.min(${page}, last); setInnerSize(size); if (to !== ${page}) setInnerPage(to); onShowSizeChange?.(to, size); onChange?.(to, size); };`,
                `  const ${sizer.prop} = ${sizer.prop}Prop ?? <${sizer.name} value={String(${selected})} options={String(${from}).split(',').map(s => s.trim()).filter(Boolean).map(s => ({ value: s, label: ${JSON.stringify(before)} + s + ${JSON.stringify(after ?? '')} }))}${sizer.passed} onChange={(v: unknown) => resize(Number(v))} />;`,
            );
        }
        return [
            ...changer,
            `  const goTo = (n: number) => { const next = Math.min(Math.max(1, n), ${count}); if (next === ${page}) return; setInnerPage(next); onChange?.(next, Number(pageSize)); };`,
            `  const step = (to: number | 'first' | 'prev' | 'next' | 'last') => { onStep?.(to); goTo(to === 'first' ? 1 : to === 'last' ? ${count} : to === 'prev' ? ${page} - 1 : to === 'next' ? ${page} + 1 : to); };`,
            `  const ${prop} = ${prop}Prop ?? pageWindowOf(${count}, ${page}).map((n, i) => <${item.name} key={i} label={n === null ? '\u2026' : String(n)} active={n === ${page}} disabled={n === null} muted={${disabled}}${item.passed.replace(/ (label|active|disabled|muted)=\{[^}]*\}/g, '')} onClick={() => { if (!${disabled} && n !== null) goTo(n); }} />);`,
        ];
    }
    const fill = slot.fillBy, half = slot.halfBy, list = slot.listBy;
    const passed = item.passed;
    const at = half ? `${half.when} && e.clientX - e.currentTarget.getBoundingClientRect().left < e.currentTarget.getBoundingClientRect().width / 2 ? i + 0.5 : i + 1` : 'i + 1';
    const halfOf = v => (half ? ` ${half.prop === 'half' ? 'half' : half.prop}={${half.when} && i === Math.floor(${v}) && ${v} % 1 >= 0.5}` : '');
    return [
        `  const ${prop} = ${prop}Prop ?? Array.from({ length: Math.max(0, Number(${fill.count}) || 0) }, (_, i) => (`,
        `    <${item.name} key={i} ${fill.prop}={i < Math.floor(${fill.value})}${halfOf(fill.value)} preview={hover !== null && i < Math.floor(hover)}${half ? ` previewHalf={hover !== null && ${half.when} && i === Math.floor(hover) && hover % 1 >= 0.5}` : ''}${list ? ` ${list.prop}={String(${list.value} ?? '').split(',')[i]?.trim() ?? ''}` : ''}${passed}`,
        `      onMouseMove={(e) => { if (${disabled}) return; const to = ${at}; if (to !== hover) { setHover(to); onHoverChange?.(to); } }}`,
        `      onClick={(e) => { if (${disabled}) return; const to = ${at}; pick(${fill.clear ? `${fill.clear} && to === ${fill.value} ? 0 : to` : 'to'}); }} />`,
        '  ));',
    ];
}

export const countedAttrs = counted => (counted && !isPage(counted) ? ['onMouseLeave={() => { setHover(null); onHoverChange?.(undefined); }}'] : []);

export function countedModuleLines(counted, sources) {
    return [...followLines([counted.item, counted.sizer]), ...(isPage(counted) ? ['', 'const WINDOW_MAX = 7;', ...sources] : [])];
}
