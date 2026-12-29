// More antd props the export alone takes, each asked for by a template: `element.picture` (Avatar's gap, srcSet, crossOrigin, draggable), `element.tabList`
// (Card's tabList and Card.Grid), `element.percentPlace` (Progress text inside the bar and a ring's strokeWidth), `element.count` (Input's count),
// `element.stepper` (InputNumber's stringMode and stepper icons) and a side panel (Drawer's push and resizable).
const side = template => template.modal?.place === 'side';

const FEATURES = [
    {
        on: t => !!t.element.picture,
        params: ['gap = 4', 'srcSet', 'crossOrigin', 'draggable'],
        lines: ["  /** The space between a text and the sides: a longer text shrinks to fit (antd). */", '  gap?: number;', '  srcSet?: string;', "  crossOrigin?: '' | 'anonymous' | 'use-credentials';", '  draggable?: boolean | \'true\' | \'false\';'],
        jsx: (t, out) => out
            .replace('      {...rest}\n    >\n', `      {...rest}\n    >\n      {src && (srcSet || crossOrigin || draggable !== undefined) && <img className="${t.id}-img" src={src} srcSet={srcSet} crossOrigin={crossOrigin} draggable={draggable} alt={alt ?? ''} />}\n`)
            .replace(`<span className="${t.id}-label">`, `<span className="${t.id}-label" ref={(el) => { if (!el) return; const room = el.parentElement!.clientWidth - gap * 2; el.style.transform = el.scrollWidth > room && room > 0 ? \`scale(\${room / el.scrollWidth})\` : ''; }}>`),
        css: id => `.${id}:has(> .${id}-img) {\n  position: relative;\n}\n.${id}-img {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  border-radius: inherit;\n}\n`,
    },
    {
        on: t => !!t.element.tabList,
        params: ['tabList', 'activeTabKey', 'defaultActiveTabKey', 'onTabChange', 'tabBarExtraContent'],
        lines: ['  /** The tabs under the head, as data. */', '  tabList?: { key: string; label?: ReactNode; tab?: ReactNode; disabled?: boolean }[];', '  activeTabKey?: string;', '  defaultActiveTabKey?: string;', '  onTabChange?: (key: string) => void;', '  tabBarExtraContent?: ReactNode;'],
        state: ['  const [innerTab, setInnerTab] = useState(defaultActiveTabKey);', '  const tab = activeTabKey ?? innerTab ?? tabList?.[0]?.key;'],
        imports: ['useState'],
        jsx: (t, out) => out.replace(new RegExp(`^( +)<div className="${t.id}-bodyBox"`, 'm'), (line, pad) => `${pad}{tabList && <div className="${t.id}-tabList" role="tablist">\n${pad}  {tabList.map(o => <button key={o.key} type="button" role="tab" aria-selected={o.key === tab} disabled={o.disabled} onClick={() => { setInnerTab(o.key); onTabChange?.(o.key); }}>{o.label ?? o.tab}</button>)}\n${pad}  {tabBarExtraContent !== undefined && <span className="${t.id}-tabExtra">{tabBarExtraContent}</span>}\n${pad}</div>}\n${line}`),
        tail: t => `/** antd's Card.Grid: a third of the card's body, with a shadow on hover. */\nexport function CardGrid({ hoverable = true, className, ...rest }: HTMLAttributes<HTMLDivElement> & { hoverable?: boolean }) {\n  return <div className={['${t.id}-grid', className].filter(Boolean).join(' ')} data-hoverable={hoverable || undefined} {...rest} />;\n}\n`,
        css: id => `.${id}-tabList {\n  display: flex;\n  gap: 32px;\n  align-self: stretch;\n  padding: 0 24px;\n  border-bottom: 1px solid rgb(0 0 0 / 0.06);\n}\n.${id}-tabList > button {\n  border: 0;\n  border-bottom: 2px solid transparent;\n  background: none;\n  padding: 12px 0;\n  font: inherit;\n  color: inherit;\n  cursor: pointer;\n}\n.${id}-tabList > button[aria-selected='true'] {\n  border-bottom-color: currentColor;\n}\n.${id}-tabList > button:disabled {\n  opacity: 0.4;\n  cursor: not-allowed;\n}\n.${id}-tabExtra {\n  margin-inline-start: auto;\n  align-self: center;\n}\n.${id} > .${id}-bodyBox:has(> .${id}-grid) {\n  flex-direction: row;\n  flex-wrap: wrap;\n  gap: 0;\n  padding: 0;\n}\n.${id}-grid {\n  box-sizing: border-box;\n  width: calc(100% / 3);\n  padding: 24px;\n  box-shadow: 1px 0 0 0 rgb(0 0 0 / 0.06), 0 1px 0 0 rgb(0 0 0 / 0.06);\n  transition: box-shadow 0.2s;\n}\n.${id}-grid[data-hoverable]:hover {\n  position: relative;\n  box-shadow: 0 1px 2px -2px rgb(0 0 0 / 0.16), 0 3px 6px rgb(0 0 0 / 0.12), 0 5px 12px 4px rgb(0 0 0 / 0.09);\n}\n`,
    },
    {
        on: t => !!t.element.percentPlace,
        params: [],
        lines: [],
        jsx: (t, out) => {
            const id = t.id, text = t.element.percentPlace;
            return out
                .replace("align?: 'start' | 'center' | 'end' };", "align?: 'start' | 'center' | 'end'; type?: 'inner' | 'outer' };")
                .replace('      {...rest}\n', "      data-percent-inner={(type === 'line' && percentPosition?.type === 'inner') || undefined}\n      {...rest}\n")
                .replace(new RegExp(`\\{(\\(.*\\)) && <span className="${id}-${text}">`), (_, when) => `{${when} && percentPosition?.type !== 'inner' && <span className="${id}-${text}">`)
                .replace(new RegExp(`^( +)(<div className="${id}-fill"[^\\n]*>\\n)`, 'm'), (_, pad, open) => `${pad}${open}${pad}  {textShown && percentPosition?.type === 'inner' && <span className="${id}-innerText">{percentLabel(format, percent)}</span>}\n`)
                .replaceAll(', 88, ', ', strokeWidth ? 100 - 2 * strokeWidth : 88, ')
                .replace(new RegExp(`(className="${id}-trackRing"[^\\n]*?<path transform="[^"]*" d=)"([^"]*)"`), (_, open, d) => `${open}{strokeWidth ? ringSectorPath(120, -90, 100 - 2 * strokeWidth, 100, 100, 'butt') : "${d}"}`);
        },
        css: id => `.${id}[data-percent-inner] .${id}-railBox,\n.${id}[data-percent-inner] .${id}-fill {\n  height: 20px;\n}\n.${id}[data-percent-inner] .${id}-fill {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n}\n.${id}-innerText {\n  padding: 0 8px;\n  color: #fff;\n  font-size: 12px;\n  line-height: 1;\n}\n`,
    },
    {
        on: t => !!t.element.count,
        params: ['count'],
        lines: ["  /** antd's count: how characters are counted, the limit and how the count reads. */", '  count?: { max?: number; strategy?: (value: string) => number; show?: boolean | ((info: { value: string; count: number; maxLength?: number }) => ReactNode); exceedFormatter?: (value: string, config: { max: number }) => string };'],
        state: ['  const countOf = (text: string) => count?.strategy?.(text) ?? text.length;', '  const limit = count?.max ?? maxLength ?? undefined;'],
        jsx: (t, out) => out
            .replace(/\(showCount === true\)/g, '(showCount === true || !!count?.show)')
            .replace(/(<span className="[\w-]+-count(?:Area)?")>\{value\.length\}\{maxLength != null \? (?:` \/ \$\{maxLength\}`) : (?:''|"")\}<\/span>/g, "$1 data-exceed={(limit !== undefined && countOf(String(value)) > limit) || undefined}>{typeof count?.show === 'function' ? count.show({ value: String(value), count: countOf(String(value)), maxLength: limit }) : `${countOf(String(value))}${limit !== undefined ? ` / ${limit}` : ''}`}</span>")
            .replace('onChange={(e) => { setInnerValue(e.target.value);', 'onChange={(e) => { if (count?.exceedFormatter && count.max !== undefined && countOf(e.target.value) > count.max) e.target.value = count.exceedFormatter(e.target.value, { max: count.max }); setInnerValue(e.target.value);'),
        css: id => `.${id} [data-exceed] {\n  color: #ff4d4f;\n}\n`,
    },
    {
        on: t => !!t.element.stepper,
        params: ['stringMode', 'upIcon', 'downIcon'],
        lines: ["  /** antd's stringMode: onChange gives the number as text, so a long decimal keeps its digits. */", '  stringMode?: boolean;', '  upIcon?: ReactNode;', '  downIcon?: ReactNode;'],
        jsx: (t, out) => ['stepUp', 'plus', 'stepDown', 'minus'].reduce(
            (s, part) => s.replace(new RegExp(`(<span className="${t.id}-${part}">)(<svg.*</svg>)(</span>)`), (_, open, svg, close) => `${open}{${part === 'stepUp' || part === 'plus' ? 'upIcon' : 'downIcon'} ?? ${svg}}${close}`),
            out.replace('onChange?.(next === "" ? null : Number(next));', 'onChange?.(next === "" ? null : stringMode ? next : Number(next));').replace(/onChange\?: \(value: number \| null\) => void;/, 'onChange?: (value: any) => void;')),
    },
    {
        // antd's confirm: under a type's icon the content starts where the title does.
        on: t => t.modal?.place === 'center' && t.props.type !== undefined,
        params: [],
        lines: [],
        jsx: (t, out) => out,
        css: id => `.${id}:has(.${id}-icon) .${id}-body {\n  padding-inline-start: 34px;\n}\n`,
    },
    {
        on: side,
        params: ['push = true', 'resizable'],
        lines: ["  /** A drawer opened inside pushes this one aside, by 180px or the distance given. */", '  push?: boolean | { distance: number | string };', "  /** A handle on the inner edge resizes the panel. */", '  resizable?: boolean | { onResizeStart?: () => void; onResize?: (size: number) => void; onResizeEnd?: () => void };'],
        jsx: (t, out) => out.replace('      {...rest}\n    >\n', `      data-no-push={push === false || undefined}\n      {...rest}\n    >\n      {resizable && <div className="${t.id}-resizer" onPointerDown={(e) => {\n        e.preventDefault();\n        const panel = e.currentTarget.parentElement!, across = placement === 'right' || placement === 'left', from = across ? e.clientX : e.clientY;\n        const size = across ? panel.offsetWidth : panel.offsetHeight, way = placement === 'right' || placement === 'bottom' ? -1 : 1;\n        const on = typeof resizable === 'object' ? resizable : {};\n        on.onResizeStart?.();\n        const move = (m: PointerEvent) => { const next = Math.max(0, size + way * ((across ? m.clientX : m.clientY) - from)); panel.style[across ? 'width' : 'height'] = \`\${next}px\`; on.onResize?.(next); };\n        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); on.onResizeEnd?.(); };\n        window.addEventListener('pointermove', move);\n        window.addEventListener('pointerup', up);\n      }} />}\n`)
            .replace("return <div className=\"" + t.id + "-wrap\"", `return <div style={typeof push === 'object' ? { '--${t.id}-push': typeof push.distance === 'number' ? \`\${push.distance}px\` : push.distance } as CSSProperties : undefined} className="${t.id}-wrap"`),
        css: id => [
            `.${id}-wrap > .${id} {\n  transition: left 0.3s, right 0.3s, top 0.3s, bottom 0.3s;\n}`,
            ...[['right', 'right'], ['left', 'left'], ['top', 'top'], ['bottom', 'bottom']].map(([at, edge]) => `.${id}-wrap[data-placement='${at}'] > .${id}:has(.${id}-wrap):not([data-no-push]) {\n  position: relative;\n  ${edge}: var(--${id}-push, 180px);\n}`),
            `.${id}:has(> .${id}-resizer) {\n  position: relative;\n}`,
            `.${id}-resizer {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  width: 4px;\n  cursor: col-resize;\n  touch-action: none;\n}`,
            `.${id}[data-placement='left'] > .${id}-resizer {\n  left: auto;\n  right: 0;\n}`,
            `.${id}[data-placement='top'] > .${id}-resizer,\n.${id}[data-placement='bottom'] > .${id}-resizer {\n  top: 0;\n  right: 0;\n  bottom: auto;\n  width: auto;\n  height: 4px;\n  cursor: row-resize;\n}`,
            `.${id}[data-placement='top'] > .${id}-resizer {\n  top: auto;\n  bottom: 0;\n}`,
        ].join('\n') + '\n',
    },
];

const featuresOf = template => FEATURES.filter(f => f.on(template));

export const extraParamsOf = template => featuresOf(template).flatMap(f => f.params);
export const extraPropLinesOf = template => featuresOf(template).flatMap(f => f.lines);

export function extraJsx(template, jsx) {
    return featuresOf(template).reduce((out, f) => {
        let next = f.jsx(template, out);
        if (f.state) next = next.replace(/^( {2}const blocked = [^\n]*\n)/m, (_, line) => `${line}${f.state.join('\n')}\n`);
        if (f.imports) next = next.replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), ...f.imports])].join(', ')} } from 'react';`);
        if (f.tail) next = next.replace(/^export const /m, () => `${f.tail(template)}\nexport const `);
        return next;
    }, jsx);
}

export const extraRules = (template, css) => [css, ...featuresOf(template).map(f => f.css?.(template.id)).filter(Boolean)].join('\n');
