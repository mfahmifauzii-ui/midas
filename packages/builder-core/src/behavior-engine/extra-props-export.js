// More antd props the export alone takes, each asked for by a template: `element.picture` (Avatar's gap, srcSet, crossOrigin, draggable), `element.tabList`
// (Card's tabList and Card.Grid), `element.percentPlace` (Progress text inside the bar and a ring's strokeWidth), `element.count` (Input's count),
// `element.stepper` (InputNumber's stringMode and stepper icons) and a side panel (Drawer's push and resizable).
import { DATE_FEATURES } from './date-props-export.js';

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
        // antd's ellipsis extras, on the text that expands.
        on: t => !!t.element.editable,
        params: ['symbol', 'suffix', 'tooltip', 'collapsible'],
        lines: ["  /** The expand control's own content. */", '  symbol?: ReactNode | ((expanded: boolean) => ReactNode);', '  /** Kept after the cut text. */', '  suffix?: ReactNode;', '  /** The whole text on hover while cut (true), or your own. */', '  tooltip?: boolean | string;', '  /** false: once expanded the text cannot be folded again. */', '  collapsible?: boolean;'],
        jsx: (t, out) => {
            const id = t.id;
            return out
                .replace(new RegExp(`<span className="${id}-label">\\{label\\}</span>`), `<span className="${id}-label" title={ellipsis && !expanded && tooltip ? (typeof tooltip === 'string' ? tooltip : String(label ?? '')) : undefined}>{label}</span>`)
                .replace(new RegExp(`^( +)(\\{.*\\(expandable === true\\)\\) && <div className="${id}-expander")`, 'm'), (_, pad, line) => `${pad}{suffix !== undefined && <span className="${id}-suffix">{suffix}</span>}\n${pad}${line.replace('(expandable === true))', '(expandable === true) && !(expanded && collapsible === false))')}`)
                .replace(new RegExp(`(<span className="${id}-expandText">)\\{expandText\\}(</span>)`), "$1{typeof symbol === 'function' ? symbol(expanded) : symbol ?? expandText}$2");
        },
        css: id => `.${id}[data-keyboard] .${id}-label {\n  border-bottom-width: 2px;\n}\n`,
    },
    {
        on: t => !!t.element.blockNode,
        params: ['blockNode = true', 'draggable', 'onDrop'],
        lines: ['  /** false: only the title takes the selected fill. */', '  blockNode?: boolean;', '  draggable?: boolean;', '  onDrop?: (info: { dragKey: string; dropKey: string }) => void;'],
        jsx: (t, out, name) => {
            const item = /^ {4}<(\w+) key=\{node\.key\} /m.exec(out);
            if (!item) return out;
            return out
                .replace('      {...rest}\n', "      data-block-node={blockNode || undefined}\n      data-show-line={showLine || undefined}\n      {...rest}\n")
                .replace(/^( {4}<\w+ key=\{node\.key\} )/m, "$1draggable={draggable && !node.disabled || undefined} onDragStart={(e: DragEvent) => { e.stopPropagation(); e.dataTransfer.setData('text/plain', node.key); }} onDragOver={(e: DragEvent) => { if (draggable) e.preventDefault(); }} onDrop={(e: DragEvent) => { e.preventDefault(); e.stopPropagation(); const from = e.dataTransfer.getData('text/plain'); if (from && from !== node.key) onDrop?.({ dragKey: from, dropKey: node.key }); }} style={{ '--depth': depth } as CSSProperties} ")
                .replace('.map(({ node, depth }) => (', '.map(({ node, depth }) => (')
                .replace(/^import type \{ ([^}]*) \} from 'react';/m, (_, names) => `import type { ${[...new Set([...names.split(', '), 'DragEvent', 'CSSProperties'])].join(', ')} } from 'react';`)
                .replace(/(Omit<HTMLAttributes<\w+(?:\['\w+'\])?>, )/, "$1'onDrop' | ");
        },
        tail: (t, name) => `/** antd's DirectoryTree: folders and files with their glyphs; a click on a folder opens or closes it. */
export const DirectoryTree = forwardRef<HTMLElementTagNameMap['ul'], ${name}Props>(function DirectoryTree({ treeData, expandedKeys, defaultExpandedKeys, onExpand, onSelect, className, ...rest }, ref) {
  const [local, setLocal] = useState<string[]>(defaultExpandedKeys ?? []);
  const open = expandedKeys ?? local;
  const glyph = (folder: boolean, on: boolean) => <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d={!folder ? 'M6 2h8l6 6v14H6zm8 1v6h6' : on ? 'M3 6h7l2 2h9v3H7l-4 8z M8 12h15l-4 8H4z' : 'M3 5h7l2 2h9v13H3z'} fill="currentColor" /></svg>;
  const iconed = (list: ${name}Node[]): ${name}Node[] => list.map(n => ({ ...n, icon: n.icon ?? glyph(!!n.children?.length, open.includes(n.key)), children: n.children && iconed(n.children) }));
  const toggle = (key: string) => { const next = open.includes(key) ? open.filter(k => k !== key) : [...open, key]; setLocal(next); return next; };
  return <${name} ref={ref} {...rest} showIcon treeData={treeData && iconed(treeData)} className={['${t.id}-directory', className].filter(Boolean).join(' ')} expandedKeys={open}
    onExpand={(keys, info) => { setLocal(keys); onExpand?.(keys, info); }}
    onSelect={(keys, info) => { if (info.node.children?.length) { const next = toggle(info.node.key); onExpand?.(next, { expanded: next.includes(info.node.key), node: info.node }); } onSelect?.(keys, info); }} />;
});
`,
        after: true,
        css: id => `.${id}[data-block-node='true'] .${id}-node {\n  width: 100%;\n}\n.${id}:not([data-block-node]) .${id}-node {\n  width: max-content;\n}\n.${id}[data-show-line] .${id}-node {\n  background-image: repeating-linear-gradient(to right, transparent 0 11px, rgb(0 0 0 / 0.15) 11px 12px, transparent 12px 24px);\n  background-repeat: no-repeat;\n  background-size: calc(var(--depth, 0) * 24px) 100%;\n}\n`,
    },
    {
        on: t => !!t.element.itemRender,
        params: ['itemRender', 'progress'],
        lines: ['  /** Draws each item around the one it would be. */', '  itemRender?: (originNode: ReactNode, file: any, fileList: any[], actions: { remove: () => void; preview: () => void; download: () => void }) => ReactNode;', '  /** The bar of a file being sent. */', '  progress?: { strokeWidth?: number; format?: string };'],
        jsx: (t, out) => out
            .replace(/files\.map\(f => \(\n( {4}<\w+ key=[\s\S]*?\n {4}<\/\w+>)\n {2}\)\);/, (_, item) => `files.map(f => {\n    const node = (\n${item}\n    );\n    return itemRender ? <Fragment key={f.uid}>{itemRender(node, f, files, { remove: () => void remove(f), preview: () => onPreview?.(f), download: () => onDownload?.(f) })}</Fragment> : node;\n  });`)
            .replace(/percent=\{Math\.round\(f\.percent \?\? 0\)\} showInfo=\{false\}/, 'percent={Math.round(f.percent ?? 0)} showInfo={progress?.format !== undefined} format={progress?.format} strokeWidth={progress?.strokeWidth}')
            .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'Fragment'])].join(', ')} } from 'react';`),
    },
    {
        // antd's zeroWidthTriggerStyle: a sider folded to nothing keeps its trigger beside it.
        on: t => !!t.element.sider,
        params: ['zeroWidthTriggerStyle'],
        lines: ["  zeroWidthTriggerStyle?: CSSProperties;"],
        jsx: (t, out) => out
            .replace(`overflow: collapsedWidth ? undefined : 'hidden' }`, `overflow: undefined }`)
            .replace(`data-collapsed={collapsed || undefined}`, 'data-collapsed={collapsed || undefined} data-zero-width={(collapsed && !collapsedWidth) || undefined}')
            .replace(`className="${t.id}-trigger"`, `className="${t.id}-trigger" style={collapsed && !collapsedWidth ? zeroWidthTriggerStyle : undefined}`),
        css: id => `.${id} [data-zero-width] {\n  position: relative;\n}\n.${id} [data-zero-width] > :not(.${id}-trigger) > :not(.${id}-trigger) {\n  display: none;\n}\n.${id} [data-zero-width] .${id}-trigger {\n  position: absolute;\n  top: 64px;\n  left: 100%;\n  width: 36px;\n  z-index: 1;\n}\n`,
    },
    {
        on: t => !!t.element.expandIcon,
        params: ['expandIcon'],
        lines: ["  /** The arrow of an option with children. */", '  expandIcon?: ReactNode;'],
        jsx: (t, out) => t.element.expandIcon === 'glyph'
            ? out.replace(new RegExp(`(<span className="${t.id}-expandIcon">)(<svg.*</svg>)(</span>)`), '$1{expandIcon ?? $2}$3')
            : out.replaceAll('<CascaderOption key=', '<CascaderOption expandIcon={expandIcon} key='),
    },
    {
        on: t => !!t.element.panel,
        params: [],
        lines: [],
        jsx: (t, out) => out,
        tail: (t, name) => `/** antd's Cascader.Panel: the columns in place, with no trigger. */\nexport function ${name}Panel(props: ${name}Props) {\n  return <${name} {...props} open className={['${t.id}-panel', props.className].filter(Boolean).join(' ')} />;\n}\n`,
        after: true,
        css: id => `.${id}.${id}-panel {\n  border: 0;\n  background: none;\n  box-shadow: none;\n  padding: 0;\n  height: auto;\n  width: max-content;\n}\n.${id}.${id}-panel > :not(.${id}-optionsBox) {\n  display: none;\n}\n.${id}.${id}-panel > .${id}-optionsBox {\n  position: static;\n}\n`,
    },
    {
        on: t => !!t.element.textArea,
        params: ['textArea', 'rows'],
        lines: ['  /** A text area as the field (antd: an Input.TextArea child). */', '  textArea?: boolean;', '  rows?: number;'],
        jsx: (t, out) => out
            .replace('<input role="combobox"', '<Field {...(textArea ? { rows } : {})} role="combobox"')
            .replace(/^( {2}return \(\n {4}<)/m, "  const Field = (textArea ? 'textarea' : 'input') as 'input';\n$1"),
        css: id => `.${id} textarea.${id}-value {\n  resize: vertical;\n  font: inherit;\n}\n`,
    },
    {
        // antd's grouped options: a heading per group.
        on: t => !!t.element.optionGroups,
        params: [],
        lines: [],
        jsx: (t, out, name) => out
            .replace(`export type ${name}Option = { value: string; label?: string; disabled?: boolean };`, `export type ${name}Option = { value: string; label?: string; disabled?: boolean; heading?: boolean; options?: ${name}Option[] };`)
            .replace(`const found: ${name}Option[] = options?.filter(matches) ?? [];`, `const found: ${name}Option[] = (options ?? []).flatMap((o): ${name}Option[] => { if (!o.options) return matches(o) ? [o] : []; const under = o.options.filter(matches); return under.length ? [{ value: \`group-\${o.label ?? o.value}\`, label: o.label ?? o.value, heading: true, disabled: true }, ...under] : []; });`)
            .replace('disabled={o.disabled} data-cursor=', 'heading={o.heading} disabled={o.disabled && !o.heading} data-cursor='),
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

const featuresOf = template => [...FEATURES, ...DATE_FEATURES].filter(f => f.on(template));

export const extraParamsOf = template => featuresOf(template).flatMap(f => f.params);
export const extraPropLinesOf = template => featuresOf(template).flatMap(f => f.lines);

export function extraJsx(template, jsx) {
    return featuresOf(template).reduce((out, f) => {
        const name = /export const (\w+) = forwardRef/.exec(out)?.[1];
        let next = f.jsx(template, out, name);
        if (f.state) next = next.replace(/^( {2}const blocked = [^\n]*\n)/m, (_, line) => `${line}${f.state.join('\n')}\n`);
        if (f.imports) next = next.replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), ...f.imports])].join(', ')} } from 'react';`);
        if (f.tail) next = f.after ? `${next.trimEnd()}\n\n${f.tail(template, name)}` : next.replace(/^export const /m, () => `${f.tail(template, name)}\nexport const `);
        return next;
    }, jsx);
}

export const extraRules = (template, css) => [css, ...featuresOf(template).map(f => f.css?.(template.id)).filter(Boolean)].join('\n');
