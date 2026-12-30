// antd props only the export takes, each asked for by the template: `element.autoSpace` names the label antd's autoInsertSpace spaces (two Chinese characters),
// `element.picture` the image prop that gets alt and onError, a side panel (`modal.place`) takes `extra` at the end of its header, `element.nests` wraps content the
// root overlays while its `spinning` holds (with its own `indicator`), `element.lineWidths` names the text lines antd's title.width and paragraph.width size, and
// `element.popupRender` the popup box antd's popupRender wraps, `element.extraFooter` the one renderExtraFooter draws under,
// `element.grid` the items box antd's List grid lays out in columns, `element.strokeParts` the parts a line's strokeWidth sizes, `element.editable` the text label antd's editable turns into a field.
import { anchorJsx, anchorPropLines, ANCHOR_PARAMS, crumbsCss, crumbsJsx, CRUMB_PARAMS, crumbPropLines } from './navigation-export.js';

import { extraJsx, extraParamsOf, extraPropLinesOf, extraRules } from './extra-props-export.js';

const extraOf = template => template.modal?.place === 'side';

export const codeParamsOf = template => [
    ...extraParamsOf(template),
    ...(template.element.autoSpace ? ['autoInsertSpace = true'] : []),
    ...(template.element.picture ? ['alt', 'onError'] : []),
    ...(extraOf(template) ? ['extra'] : []),
    ...(template.element.nests ? ['indicator', 'children'] : []),
    ...(template.element.lineWidths ? ['titleWidth', 'paragraphWidth'] : []),
    ...(template.element.strokeParts ? ['strokeWidth'] : []),
    ...(template.element.grid ? ['grid'] : []),
    ...(template.element.popupRender ? ['popupRender'] : []),
    ...(template.element.extraFooter ? ['renderExtraFooter'] : []),
    ...(template.element.ownHref ? ['href'] : []),
    ...(template.element.editable ? ['editable'] : []),
    ...(template.element.autoPercent ? ['percent: percentProp = null'] : []),
    ...(template.element.percentPlace ? ['percentPosition'] : []),
    ...(template.element.routes ? CRUMB_PARAMS : []),
    ...(template.element.scrollSpy ? ANCHOR_PARAMS : []),
    ...(template.element.sider ? ['defaultCollapsed', 'onCollapse', 'collapsedWidth = 80', 'trigger', 'reverseArrow', 'breakpoint', 'onBreakpoint'] : []),
];

export const codePropNamesOf = template => codeParamsOf(template).map(p => p.split(/[ :]/)[0]);

export const codePropLinesOf = template => [
    ...extraPropLinesOf(template),
    ...(template.element.autoSpace ? ["  /** antd's autoInsertSpace: a space between a label's two Chinese characters. */", '  autoInsertSpace?: boolean;'] : []),
    ...(template.element.picture ? ['  alt?: string;', '  /** The picture did not load. */', '  onError?: () => void;'] : []),
    ...(extraOf(template) ? ['  extra?: ReactNode;'] : []),
    ...(template.element.nests ? ["  /** antd's indicator: drawn in place of the built-in one. */", '  indicator?: ReactNode;', "  /** The content the spinner covers while spinning. */", '  children?: ReactNode;'] : []),
    ...(template.element.lineWidths ? ['  titleWidth?: number | string;', "  /** One width is the last line's, a list is each line's. */", '  paragraphWidth?: number | string | (number | string)[];'] : []),
    ...(template.element.ownHref ? ['  href?: string;'] : []),
    ...(template.element.sider ? [
        "  /** antd's Layout.Sider: a trigger under the sider folds it; `collapsed` given keeps the state the host's. */", '  defaultCollapsed?: boolean;',
        "  onCollapse?: (collapsed: boolean, type: 'clickTrigger' | 'responsive') => void;", '  collapsedWidth?: number;', "  /** The trigger's content; null draws none. */", '  trigger?: ReactNode;',
        '  reverseArrow?: boolean;', "  breakpoint?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';", '  onBreakpoint?: (broken: boolean) => void;',
    ] : []),
    ...(template.element.editable ? ["  /** antd's editable: an edit button turns the text into a field; Enter or leaving it keeps the text, Escape drops it. */", '  editable?: boolean | { onStart?: () => void; onChange?: (value: string) => void; onCancel?: () => void; onEnd?: () => void; maxLength?: number };'] : []),
    ...(template.element.strokeParts ? ["  /** A line's thickness in pixels. */", '  strokeWidth?: number;'] : []),
    ...(template.element.autoPercent ? ["  /** 'auto' creeps toward 100 while spinning and never gets there (antd). */", "  percent?: number | 'auto' | null;"] : []),
    ...(template.element.percentPlace ? ["  /** Where a line's text sits: beside it at the start or the end, or centred under it. */", "  percentPosition?: { align?: 'start' | 'center' | 'end' };"] : []),
    ...(template.element.grid ? ["  /** antd's grid: the items in `column` columns, `gutter` pixels apart. */", '  grid?: { column?: number; gutter?: number };'] : []),
    ...(template.element.popupRender ? ["  /** antd's popupRender: draws the popup's content around the options it is given. */", '  popupRender?: (menu: ReactNode) => ReactNode;'] : []),
    ...(template.element.extraFooter ? ["  /** antd's renderExtraFooter: drawn under the popup's panel. */", '  renderExtraFooter?: () => ReactNode;'] : []),
    ...(template.element.routes ? crumbPropLines : []),
    ...(template.element.scrollSpy ? anchorPropLines : []),
];

export const codePropsJsx = (template, jsx) => extraJsx(template, ownJsx(template, jsx));

function ownJsx(template, jsx) {
    const { autoSpace, picture } = template.element, id = template.id;
    let out = jsx;
    if (autoSpace) {
        // antd leaves a label beside an icon as it is.
        out = out.replace(`<span className="${id}-${autoSpace}">{${autoSpace}}</span>`, `<span className="${id}-${autoSpace}">{autoInsertSpace && !hasIcon && !loading && typeof ${autoSpace} === 'string' && /^[\\u4e00-\\u9fa5]{2}$/.test(${autoSpace}) ? ${autoSpace}.split('').join(' ') : ${autoSpace}}</span>`);
    }
    if (picture) {
        out = out
            .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useEffect'])].join(', ')} } from 'react';`)
            .replace(/^( {2}return \(\n {4}<)/m, `  useEffect(() => { if (!${picture} || !onError) return; const picture = new Image(); picture.onerror = () => onError(); picture.src = ${picture}; }, [${picture}, onError]);\n$1`)
            .replace('      {...rest}\n', `      role={${picture} && alt ? 'img' : undefined}\n      aria-label={${picture} ? alt : undefined}\n      {...rest}\n`);
    }
    const { grid, popupRender, extraFooter } = template.element;
    // The box's whole element: its opening line, its children, and the closing tag at the same indent.
    const boxOf = slot => new RegExp(`^( *)(<div className="${id}-${slot}"[^\\n]*>\\n)([\\s\\S]*?)(\\n\\1</div>)`, 'm');
    if (popupRender) out = out.replace(boxOf(popupRender), (_, pad, open, inner, close) => `${pad}${open}${pad}  {(popupRender ?? ((menu: ReactNode) => menu))(<>\n${inner}\n${pad}  </>)}${close}`);
    if (extraFooter) out = out.replace(boxOf(extraFooter), (_, pad, open, inner, close) => `${pad}${open}${inner}\n${pad}  {renderExtraFooter && <div className="${id}-extraFooter">{renderExtraFooter()}</div>}${close}`);
    if (grid) out = out.replace(`<div className="${id}-${grid}">`, `<div className="${id}-${grid}" data-host-grid={grid ? '' : undefined} style={grid && { display: 'grid', gridTemplateColumns: \`repeat(\${grid.column ?? 1}, minmax(0, 1fr))\`, gap: grid.gutter ?? 0 }}>`);
    if (extraOf(template)) out = out.replace(`        {(closable === true) && <div className="${id}-closer"`, `        {extra !== undefined && <div className="${id}-extra">{extra}</div>}\n$&`);
    const { nests, lineWidths, strokeParts, ownHref, editable, sider, autoPercent, percentPlace } = template.element;
    if (autoPercent) {
        const state = [
            '  const [creep, setCreep] = useState(0);',
            "  const auto = percentProp === 'auto';",
            '  useEffect(() => {',
            '    if (!auto || !spinningProp) return;',
            '    setCreep(0);',
            '    const timer = setInterval(() => setCreep(p => p + (100 - p) * (p <= 30 ? 0.05 : p <= 70 ? 0.03 : p <= 96 ? 0.01 : 0)), 200);',
            '    return () => clearInterval(timer);',
            '  }, [auto, spinningProp]);',
            '  const percent = auto ? creep : percentProp;',
        ].join('\n');
        out = out.replace('  percent?: number | null;\n', '').replace('percent = null, ', '').replace(/^( {2}const blocked = [^\n]*\n)/m, `$1${state}\n`)
            .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useEffect'])].join(', ')} } from 'react';`);
    }
    if (percentPlace) out = out.replace('      {...rest}\n    >\n', `      data-percent-align={type === 'line' ? percentPosition?.align : undefined}\n      {...rest}\n    >\n`);
    if (sider) {
        const state = [
            '  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed ?? false);',
            '  const collapsed = collapsedProp ?? innerCollapsed;',
            "  const collapse = (next: boolean, type: 'clickTrigger' | 'responsive') => { setInnerCollapsed(next); onCollapse?.(next, type); };",
            '  const collapsedRef = useRef(collapsed);',
            '  collapsedRef.current = collapsed;',
            '  useEffect(() => {',
            '    if (!breakpoint) return;',
            "    const media = window.matchMedia(`(max-width: ${{ xs: 479.98, sm: 575.98, md: 767.98, lg: 991.98, xl: 1199.98, xxl: 1599.98 }[breakpoint]}px)`);",
            "    const apply = () => { onBreakpoint?.(media.matches); if (collapsedRef.current !== media.matches) collapse(media.matches, 'responsive'); };",
            '    apply();',
            "    media.addEventListener('change', apply);",
            "    return () => media.removeEventListener('change', apply);",
            '  }, [breakpoint]);',
        ].join('\n');
        out = out
            .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useEffect', 'useRef', 'isValidElement', 'cloneElement'])].join(', ')} } from 'react';`)
            .replace(/^import type \{ ([^}]*) \} from 'react';/m, (_, names) => `import type { ${[...new Set([...names.split(', '), 'ReactElement'])].join(', ')} } from 'react';`)
            .replace('collapsed = false, ', 'collapsed: collapsedProp, ')
            .replace(/^( {2}const blocked = [^\n]*\n)/m, `$1${state}\n`)
            .replace(`{${sider.slot}}</div>}`, () => `{collapsed && isValidElement(${sider.slot}) && typeof ${sider.slot}.type !== 'string' ? cloneElement(${sider.slot} as ReactElement<{ inlineCollapsed?: boolean }>, { inlineCollapsed: true }) : ${sider.slot}}</div>}`)
            .replace(`<div className="${id}-${sider.box}">`, () => `<div className="${id}-${sider.box}" data-collapsed={collapsed || undefined} style={collapsed ? { width: collapsedWidth, minWidth: 0, overflow: collapsedWidth ? undefined : 'hidden' } : undefined}>`)
            // The drawn trigger bar is the button; `trigger` replaces its arrow, null takes the bar away.
            .replace(new RegExp(`\\{(\\(?collapsible[^\\n]*?) && <div className="${id}-triggerBox">([\\s\\S]*?)</div>\\}`), (_, when, inside) => `{${when} && trigger !== null && <div className="${id}-triggerBox" role="button" tabIndex={0} aria-label="Collapse" aria-expanded={!collapsed} onClick={() => collapse(!collapsed, 'clickTrigger')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); collapse(!collapsed, 'clickTrigger'); } }}>{trigger ?? <>${inside.replace('String(triggerPointsRight) === "true"', '(String(triggerPointsRight) === "true") !== (!!reverseArrow && siderPosition !== \'right\')')}</>}</div>}`);
    }
    if (editable) {
        const field = `<textarea className="${id}-edit" autoFocus rows={1} maxLength={edit.maxLength} value={draft ?? ''} onChange={(e) => setDraft(e.target.value)} onBlur={() => endEdit(true)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); endEdit(true); } else if (e.key === 'Escape') endEdit(false); }} />`;
        const start = `<button type="button" className="${id}-edit-start" aria-label="Edit" onClick={() => { edit.onStart?.(); setDraft(String(label ?? '')); }}><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M4 16.5V20h3.5L18 9.5 14.500 6 4 16.500zM19.500 8l1.200-1.200a1 1 0 0 0 0-1.400l-2.100-2.100a1 1 0 0 0-1.400 0L16 4.500 19.500 8z" fill="currentColor" /></svg></button>`;
        out = out
            .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useEffect'])].join(', ')} } from 'react';`)
            .replace(new RegExp(`(^|[{,] )${editable} = `, 'm'), `$1${editable}: ${editable}Prop = `)
            .replace(/^( {2}const blocked = [^\n]*\n)/m, `$1  const [edited, setEdited] = useState<string | null>(null);\n  useEffect(() => { setEdited(null); }, [${editable}Prop]);\n  const ${editable} = edited ?? ${editable}Prop;\n  const [draft, setDraft] = useState<string | null>(null);\n  const edit = typeof editable === 'object' ? editable : {};\n  const endEdit = (save: boolean) => { if (draft === null) return; setDraft(null); if (!save) { edit.onCancel?.(); return; } const next = draft.trim(); setEdited(next); edit.onChange?.(next); edit.onEnd?.(); };\n`)
            .replace(new RegExp(`^( +)(.*<span className="${id}-${editable}">.*)$`, 'm'), (_, pad, line) => `${pad}{draft !== null ? ${field} : <>\n${pad}${line}\n${pad}{editable && !disabled && ${start}}\n${pad}</>}`);
    }
    if (template.element.routes) out = crumbsJsx(template, out);
    if (template.element.scrollSpy) out = anchorJsx(out);
    if (ownHref) out = out.replace('      {...rest}\n', '      href={href}\n      {...rest}\n');
    if (lineWidths) {
        out = out.replace(`<div className="${id}-${lineWidths.title}">`, `<div className="${id}-${lineWidths.title}" style={{ width: titleWidth }}>`)
            .replace(new RegExp(`<div className="${id}-${lineWidths.rows}(\\d+)">`, 'g'), (_, n) => `<div className="${id}-${lineWidths.rows}${n}" style={{ width: Array.isArray(paragraphWidth) ? paragraphWidth[${n - 1}] : Number(rows) === ${n} ? paragraphWidth : undefined }}>`);
    }
    if (strokeParts) {
        for (const part of strokeParts) out = out.replaceAll(new RegExp(`className="${id}-${part}"`, 'g'), `className="${id}-${part}" style={strokeWidth ? { height: strokeWidth } : undefined}`);
    }
    if (nests) {
        out = out.replace('      {...rest}\n    >\n', `      data-indicator={indicator ? '' : undefined}\n      {...rest}\n    >\n      {spinning && indicator}\n`)
            .replace(/\n {2}return \(\n( {4}<[\s\S]*?)\n {2}\);\n\}\);/, (_, spinner) => `\n  const spinner = (\n${spinner}\n  );\n  if (children === undefined) return spinner;\n  return (\n    <div className="${id}-nested">\n      {spinning && spinner}\n      <div className="${id}-content" data-spinning={spinning || undefined} aria-busy={spinning}>{children}</div>\n    </div>\n  );\n});`);
    }
    return out;
}

/** The rules those props need beside the component's own. */
export const codePropRules = (template, css) => extraRules(template, ownRules(template, css));

function ownRules(template, css) {
    const id = template.id;
    const footer = template.element.extraFooter;
    if (footer) return [css, `.${id}-${footer}:has(> .${id}-extraFooter) {\n  flex-wrap: wrap;\n}\n.${id}-extraFooter {\n  flex-basis: 100%;\n  box-sizing: border-box;\n  padding: var(--md-space4) var(--md-space12);\n}\n`].join('\n');
    if (template.element.editable) {
        return [css,
            `.${id}-edit {\n  font: inherit;\n  color: inherit;\n  width: 100%;\n  border: 1px solid currentColor;\n  border-radius: var(--md-borderRadiusSM);\n  padding: 0 var(--md-space4);\n  background: transparent;\n  resize: none;\n  field-sizing: content;\n}\n`,
            `.${id}-edit-start {\n  width: var(--${id}-icon-size, 1em);\n  height: var(--${id}-icon-size, 1em);\n  padding: 0;\n  margin-inline-start: var(--md-space4);\n  border: 0;\n  background: none;\n  cursor: pointer;\n  color: var(--${id}-copy-fg, currentColor);\n  vertical-align: middle;\n}\n`].join('\n');
    }
    if (template.element.percentPlace) {
        const text = template.element.percentPlace;
        return `${css}\n.${id}[data-percent-align="start"] > .${id}-${text} {\n  order: -1;\n}\n.${id}[data-percent-align="center"] {\n  flex-direction: column;\n  align-items: center;\n}\n.${id}[data-percent-align="center"] > * {\n  flex: none;\n}\n.${id}[data-percent-align="center"] > .${id}-railBox {\n  width: 100%;\n}\n`;
    }
    if (template.element.sider) {
        const { box } = template.element.sider;
        // The difference blend reads on the dark sider and on the light one.
        return `${css}\n.${id}-${box} {\n  position: relative;\n}\n.${id}-triggerBox {\n  cursor: pointer;\n}\n.${id}-${box}[data-collapsed] > .${id}-logoBox {\n  overflow: hidden;\n}\n`;
    }
    if (template.element.routes) return `${css}\n${crumbsCss(id)}`;
    if (template.element.scrollSpy) return `${css}\n.${id}[data-affix] {\n  position: sticky;\n  top: var(--${id}-offset-top, 0);\n}\n`;
    if (!template.element.nests) return css;
    return [css,
        `.${id}-nested {\n  position: relative;\n}\n`,
        `.${id}-nested > .${id} {\n  position: absolute;\n  inset: 0;\n  z-index: 1;\n  margin: auto;\n  width: max-content;\n  height: max-content;\n}\n`,
        `.${id}-content[data-spinning] {\n  opacity: 0.5;\n  pointer-events: none;\n  user-select: none;\n}\n`,
        `.${id}[data-indicator] > [class$="Box"] {\n  display: none;\n}\n`].join('\n');
}
