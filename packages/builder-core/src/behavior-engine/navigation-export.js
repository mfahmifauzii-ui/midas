// The export-only props of the two navigations drawn from data: Breadcrumb (antd's params, itemRender, per-item menu, and the hidden items behind the ellipsis)
// and Anchor (affix, offsetTop, targetOffset, bounds, getContainer, getCurrentAnchor, following the scroll and scrolling to the target).

export const CRUMB_PARAMS = ['params', 'itemRender'];

export const crumbPropLines = [
    "  /** Fills each `:name` of a title or path (antd). */",
    '  params?: Record<string, string>;',
    '  /** Draws an item itself, in place of the link. */',
    '  itemRender?: (route: BreadcrumbRoute, params: Record<string, string>, routes: BreadcrumbRoute[], paths: string[]) => ReactNode;',
];

export function crumbsJsx(template, jsx) {
    const id = template.id;
    const name = /export const (\w+) = forwardRef/.exec(jsx)?.[1];
    const item = /const (\w+) = data \? data\.map\(\(o, i\) => <(\w+) key=\{o\.key\} label=\{o\.title\} href=\{o\.href\}(.*?) \/>\) : (\w+) as ReactNode;/.exec(jsx);
    if (!item) return jsx;
    const [line, slot, child, passed, own] = item;
    const types = [
        "export type BreadcrumbMenuEntry = { key: string; label: ReactNode; href?: string; onClick?: () => void };",
        `export type BreadcrumbRoute = ${name}Entry & { path?: string; menu?: { items: BreadcrumbMenuEntry[] }; onClick?: () => void };`,
        '',
        // A native disclosure: the keyboard opens it, leaving it or Escape closes it.
        'function CrumbMenu({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {',
        '  return (',
        `    <details className="${id}-drop" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) e.currentTarget.open = false; }} onKeyDown={(e) => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); } }} onClick={(e) => { if (!(e.target as HTMLElement).closest('summary')) e.currentTarget.open = false; }}>`,
        '      <summary aria-label={label}>{trigger}</summary>',
        '      <ul>{children}</ul>',
        '    </details>',
        '  );',
        '}',
    ].join('\n');
    const data = [
        "const fill = (text: string | undefined) => text?.replace(/:(\\w+)/g, (whole: string, key: string) => params?.[key] ?? whole);",
        '  const paths: string[] = [];',
        `  const ${slot} = data ? (data as BreadcrumbRoute[]).map((o, i) => {`,
        '    if (o.path !== undefined) paths.push(fill(o.path)!);',
        "    const href = o.href ?? (o.path !== undefined ? `#/${paths.join('/')}` : undefined);",
        `    const link = itemRender ? itemRender(o, params ?? {}, data as BreadcrumbRoute[], [...paths]) : <${child} label={fill(o.title)} href={href} onClick={o.onClick}${passed} />;`,
        "    return (",
        "      <span key={o.key} style={{ display: 'contents' }}>",
        '        {link}',
        '        {o.menu && (',
        `          <CrumbMenu label="Menu" trigger={<span aria-hidden="true">▾</span>}>`,
        "            {o.menu.items.map(m => <li key={m.key}>{m.href !== undefined ? <a href={m.href} onClick={m.onClick}>{m.label}</a> : <button type=\"button\" onClick={m.onClick}>{m.label}</button>}</li>)}",
        '          </CrumbMenu>',
        '        )}',
        '      </span>',
        '    );',
        `  }) : ${own} as ReactNode;`,
    ].join('\n');
    return jsx
        .replace(line, () => data)
        .replace(`  items?: ${name}Entry[];`, '  items?: BreadcrumbRoute[];')
        .replace(`export type ${name}Props = `, () => `${types}\n\nexport type ${name}Props = `)
        .replace(new RegExp(`out\\.push\\(<li key="ellipsis"><span className="${id}-ellipsis">\\{("[^"]*")\\}</span></li>\\);`), (_, text) => `out.push(<li key="ellipsis"><CrumbMenu label="More" trigger={<span className="${id}-ellipsis">{${text}}</span>}>{list.slice(1, n - 1).map((hidden, k) => <li key={k}>{hidden}</li>)}</CrumbMenu></li>);`);
}

export const crumbsCss = id => `.${id}-drop {
  position: relative;
}
.${id}-drop > summary {
  cursor: pointer;
  list-style: none;
}
.${id}-drop > summary::-webkit-details-marker {
  display: none;
}
.${id}-drop > ul {
  position: absolute;
  top: 100%;
  inset-inline-start: 0;
  z-index: 1050;
  margin: var(--md-space4) 0 0;
  padding: var(--md-space4);
  list-style: none;
  width: max-content;
  background: var(--md-colorBgElevated);
  color: var(--md-colorText);
  border-radius: var(--md-borderRadiusLG);
  box-shadow: var(--md-boxShadowSecondary);
}
.${id}-drop > ul > li > * {
  display: flex;
  width: 100%;
  padding: var(--md-space4) var(--md-space8);
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-decoration: none;
  cursor: pointer;
}
`;

export const ANCHOR_PARAMS = ['affix = true', 'offsetTop = 0', 'targetOffset', 'bounds = 5', 'getContainer', 'getCurrentAnchor'];

export const anchorPropLines = [
    '  /** The links stay in view while the page scrolls. */',
    '  affix?: boolean;',
    '  offsetTop?: number;',
    '  targetOffset?: number;',
    '  bounds?: number;',
    '  getContainer?: () => HTMLElement | Window;',
    "  /** Says which link is the current one, from the one the scroll found. */",
    '  getCurrentAnchor?: (activeLink: string) => string;',
];

export function anchorJsx(jsx) {
    const chosen = /^ {2}const chosen = (.*);\n/m.exec(jsx), choose = /^ {2}const choose = [^\n]*\n/m.exec(jsx);
    if (!chosen || !choose) return jsx;
    const follow = [
        '  const offset = targetOffset ?? offsetTop;',
        '  const spy = useRef({ data, chosen, choose, locked: 0 });',
        '  Object.assign(spy.current, { data, chosen, choose });',
        '  useEffect(() => {',
        '    const box = getContainer?.() ?? window;',
        '    const follow = () => {',
        '      const { data, chosen, choose, locked } = spy.current;',
        '      if (!data || Date.now() < locked) return;',
        '      const top = box === window ? 0 : (box as HTMLElement).getBoundingClientRect().top;',
        '      let key: string | undefined, best = -Infinity;',
        '      for (const o of data) {',
        "        const target = o.href?.startsWith('#') ? document.getElementById(o.href.slice(1)) : null;",
        '        const at = target ? target.getBoundingClientRect().top - top : undefined;',
        '        if (at !== undefined && at <= offset + bounds && at > best) { key = o.key; best = at; }',
        '      }',
        '      if (key !== undefined && key !== chosen[0]) choose(key, true);',
        '    };',
        "    box.addEventListener('scroll', follow);",
        "    return () => box.removeEventListener('scroll', follow);",
        '  }, [getContainer, offset, bounds]);',
        '  const scrollToTarget = (href: string | undefined, event: { preventDefault: () => void }) => {',
        "    const target = href?.startsWith('#') ? document.getElementById(href.slice(1)) : null;",
        '    if (!target) return;',
        '    event.preventDefault();',
        '    const box = getContainer?.() ?? window;',
        '    const from = box === window ? window.scrollY : (box as HTMLElement).scrollTop - (box as HTMLElement).getBoundingClientRect().top;',
        // The scroll passes the links between: it is not followed until it has landed.
        '    spy.current.locked = Date.now() + 600;',
        "    box.scrollTo({ top: from + target.getBoundingClientRect().top - offset, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });",
        "    window.history.pushState(null, '', href);",
        '  };',
    ].join('\n');
    // antd's nested links: drawn flat in order, each a step in.
    const nested = jsx
        .replace('export type AnchorEntry = { ', 'export type AnchorEntry = { children?: AnchorEntry[]; level?: number; ')
        .replace('const data = dataOf<AnchorEntry>(items);', "const flat = (list: AnchorEntry[], level: number): AnchorEntry[] => list.flatMap(o => [{ ...o, level }, ...flat(o.children ?? [], level + 1)]);\n  const tree = dataOf<AnchorEntry>(items);\n  const data = tree ? flat(tree, 0) : undefined;")
        .replace('<AnchorLink key={o.key} ', '<AnchorLink key={o.key} style={o.level ? { paddingInlineStart: o.level * 16 } : undefined} ');
    return nested
        .replace(chosen[0], () => `  const current = ${chosen[1]};\n  const chosen = getCurrentAnchor ? (data ?? []).filter(o => o.href === getCurrentAnchor(data?.find(d => d.key === current[0])?.href ?? '')).map(o => o.key) : current;\n`)
        .replace(choose[0], () => `${choose[0]}${follow}\n`)
        .replace('if (!o.disabled) press(o.key);', 'if (!o.disabled) { press(o.key); scrollToTarget(o.href, e); }')
        .replace('      {...rest}\n', "      data-affix={affix || undefined}\n      {...rest}\n")
        .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useEffect', 'useRef'])].join(', ')} } from 'react';`);
}
