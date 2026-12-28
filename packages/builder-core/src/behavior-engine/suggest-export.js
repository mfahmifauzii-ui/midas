// An Autocomplete's React export as antd's AutoComplete: `options` are drawn as Select Options under the field, filtered by the typed text, opened by focus and typing, and
// moved through with the arrows; a pick writes the value and is told (onSelect). The host may still give the option elements itself (children).

export function suggestExportOf(template, binding, variables, bindingOf, tools, itemPartOf) {
    const slot = (template.slots ?? []).find(s => s.suggest === true);
    if (!slot) return null;
    const item = itemPartOf(template, binding, variables, bindingOf, tools, slot.id);
    return item ? { box: slot.box, item } : null;
}

const EXTRA = ['options', 'open', 'defaultOpen', 'onOpenChange', 'onSelect', 'onSearch', 'filterOption = true', 'notFoundContent', 'defaultActiveFirstOption = true', 'backfill'];

const propLines = name => [
    `  options?: ${name}Option[];`,
    '  open?: boolean;',
    '  defaultOpen?: boolean;',
    '  onOpenChange?: (open: boolean) => void;',
    `  onSelect?: (value: string, option: ${name}Option) => void;`,
    '  onSearch?: (value: string) => void;',
    `  filterOption?: boolean | ((input: string, option: ${name}Option) => boolean);`,
    '  notFoundContent?: string;',
    '  defaultActiveFirstOption?: boolean;',
    '  /** The arrows write the option into the field. */',
    '  backfill?: boolean;',
];

function stateLines(name, item) {
    return [
        '  const [openLocal, setOpenLocal] = useState(defaultOpen ?? false);',
        '  const [moved, setMoved] = useState<number | null>(null);',
        "  const typed = String(value ?? '');",
        `  const matches = (o: ${name}Option) => typeof filterOption === 'function' ? filterOption(typed, o) : !filterOption || String(o.label ?? o.value).toLowerCase().includes(typed.toLowerCase());`,
        `  const found: ${name}Option[] = options?.filter(matches) ?? [];`,
        "  const shown = (openProp ?? openLocal) && !disabled && !readOnly && (options ? found.length > 0 || !!notFoundContent : children != null);",
        '  const setOpen = (next: boolean) => { if (next !== (openProp ?? openLocal)) onOpenChange?.(next); setOpenLocal(next); };',
        '  const first = defaultActiveFirstOption ? found.findIndex(o => !o.disabled) : -1;',
        '  const active = moved ?? first;',
        `  const pick = (o: ${name}Option) => { if (o.disabled) return; setInnerValue(o.value); onChange?.({ target: { value: o.value } } as ReactChangeEvent<HTMLInputElement>); onSelect?.(o.value, o); setMoved(null); setOpen(false); };`,
        '  const step = (by: 1 | -1) => { let at = active; for (let i = 0; i < found.length; i++) { at = (at + by + found.length) % found.length; if (at < 0) at = found.length - 1; if (!found[at].disabled) { setMoved(at); return; } } };',
        '  const keys = (e: ReactKeyboardEvent) => {',
        "    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!shown) setOpen(true); else step(e.key === 'ArrowDown' ? 1 : -1); }",
        "    else if (e.key === 'Enter' && shown && found[active]) { e.preventDefault(); pick(found[active]); }",
        "    else if (e.key === 'Escape') setOpen(false);",
        '  };',
        `  const items = !options ? undefined : found.length === 0 ? <${item.name} label={notFoundContent} disabled${item.passed} /> : found.map((o, i) => <${item.name} key={o.value} label={String(o.label ?? o.value)} disabled={o.disabled} data-cursor={i === active || undefined} onClick={() => pick(o)}${item.passed} />);`,
    ];
}

export function suggestExportJsx(template, jsx, plan) {
    if (!plan) return jsx;
    const name = /export const (\w+) = forwardRef/.exec(jsx)?.[1], id = template.id;
    const { item, box } = plan;
    const maps = Object.keys(item.maps).length ? [`const FOLLOW_${item.id}: Record<string, Record<string, string | undefined>> = ${JSON.stringify(item.maps)};`] : [];
    return jsx
        .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState'])].join(', ')} } from 'react';`)
        .replace(/^import type \{ ([^}]*) \} from 'react';/m, (_, names) => `import type { ${[...new Set([...names.split(', '), 'KeyboardEvent as ReactKeyboardEvent'])].join(', ')} } from 'react';`)
        .replace(`import './${name}.css';`, [`import './${name}.css';`, `import { ${item.name} } from './${item.name}';`, ...maps].join('\n'))
        .replace(`export type ${name}Props = `, `export type ${name}Option = { value: string; label?: string; disabled?: boolean };\nexport type ${name}Props = `)
        .replace(/(Omit<HTMLAttributes<\w+(?:\['\w+'\])?>, )/, "$1'onSelect' | ")
        .replace('  className?: string;\n', [...propLines(name), '  className?: string;', ''].join('\n'))
        .replace(new RegExp(`(function ${name}\\(\\{[^\\n]*?, )className, `), `$1${EXTRA.map(p => p.replace(/^open$/, 'open: openProp')).join(', ')}, className, `)
        .replace(/^( {2}return \(\n {4}<)/m, `${stateLines(name, item).join('\n')}\n$1`)
        .replace('onChange={(e) => { setInnerValue(e.target.value); onChange?.(e); }}', 'onChange={(e) => { setInnerValue(e.target.value); onChange?.(e); onSearch?.(e.target.value); setMoved(null); setOpen(true); }}')
        .replace('<input ', `<input role="combobox" aria-expanded={shown} autoComplete="off" `)
        .replace(`className="${id}-value" value={value}`, `className="${id}-value" value={backfill && shown && moved !== null && found[moved] ? found[moved].value : value}`)
        .replace('      onFocus={onFocus}\n      onBlur={onBlur}\n', '      data-open={shown || undefined}\n      onFocus={(e) => { onFocus?.(e); setOpen(true); }}\n      onBlur={(e) => { onBlur?.(e); if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}\n      onKeyDown={keys}\n')
        .replace(`<div className="${id}-${box}">\n        {children ?? (<>`, `<div className="${id}-${box}" onMouseDown={(e) => e.preventDefault()}>\n        {items ?? children ?? (<>`);
}

export function suggestRules(css, template, plan) {
    return plan ? `${css}\n.${template.id}-${plan.box} > [data-cursor] {\n  background-color: color-mix(in srgb, currentColor 4%, transparent);\n}\n` : css;
}
