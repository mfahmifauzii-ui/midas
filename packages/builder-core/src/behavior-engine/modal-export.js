// A Dialog's or Drawer's export takes antd's `open`: while the host holds it, the panel is drawn over a mask (a press on it cancels unless `maskClosable` is off) and
// leaves when `open` turns false. Without `open` the panel stays where it is put, as before. A template's `modal` names the mask token and how the panel is placed.
export const modalProps = template => (template.modal ? ['open', 'mask', 'maskClosable', ...(template.modal.place === 'center' ? ['centered', 'onOk'] : [])] : []);

export function modalPropLines(template) {
    if (!template.modal) return [];
    return ['  open?: boolean;', '  mask?: boolean;', '  maskClosable?: boolean;', ...(template.modal.place === 'center' ? ['  centered?: boolean;', "  /** antd's name for onConfirm. */", '  onOk?: () => void | Promise<unknown>;'] : [])];
}

export function modalJsx(template, jsx) {
    const modal = template.modal;
    if (!modal) return jsx;
    const id = template.id;
    const center = modal.place === 'center';
    let out = jsx
        // A panel opened again is whole again, and a closed one hears no key.
        .replace('  const [dismissed, setDismissed] = useState(false);\n', '  const [dismissed, setDismissed] = useState(false);\n  useEffect(() => { if (open) setDismissed(false); }, [open]);\n')
        .replace("e.key === 'Escape' && closeOnEsc && !dismissed", "e.key === 'Escape' && closeOnEsc && !dismissed && open !== false")
        .replace('[dismissed, closeOnEsc, onClose]', '[dismissed, closeOnEsc, onClose, open]')
        .replace('  if (dismissed) return null;\n', '  if (dismissed || open === false) return null;\n');
    if (center) out = out.replace('await onConfirm?.();', 'await (onOk ?? onConfirm)?.();');
    const close = out.includes('const cancel = ') ? 'cancel()' : 'setDismissed(true); onClose?.()';
    const side = center ? "data-centered={centered || undefined}" : 'data-placement={placement}';
    return out.replace(/\n {2}return \(\n( {4}<[\s\S]*?)\n {2}\);\n\}\);/, (_, panel) => `\n  const panel = (\n${panel}\n  );\n  if (open === undefined) return panel;\n  return <div className="${id}-wrap" ${side} data-no-mask={mask === false || undefined} onClick={(e) => { if (e.target === e.currentTarget && maskClosable !== false) { ${close}; } }}>{panel}</div>;\n});`);
}

/** antd's useModal for a centred panel: `const [modal, holder] = useDialog()`, then modal.confirm(config) or info/success/error/warning (one button) from any handler. */
export function modalApiJsx(template, jsx) {
    if (template.modal?.place !== 'center') return jsx;
    const name = /export const (\w+) = forwardRef/.exec(jsx)?.[1];
    if (!name) return jsx;
    const lines = [
        `export type ${name}Config = Omit<${name}Props, 'open' | 'content'> & { content?: string };`,
        `export function use${name}() {`,
        `  const [list, setList] = useState<(${name}Config & { key: number; single: boolean })[]>([]);`,
        '  const next = useRef(0);',
        '  const api = useMemo(() => {',
        `    const opener = (single: boolean) => (config: ${name}Config) => {`,
        '      const key = ++next.current;',
        '      setList(l => [...l, { ...config, key, single }]);',
        `      return { destroy: () => setList(l => l.filter(i => i.key !== key)), update: (part: ${name}Config) => setList(l => l.map(i => (i.key === key ? { ...i, ...part } : i))) };`,
        '    };',
        '    return { confirm: opener(false), info: opener(true), success: opener(true), error: opener(true), warning: opener(true) };',
        '  }, []);',
        '  const holder = <>{list.map(({ key, single, content, onClose, ...config }, i) => (',
        `    <${name} closable={false} maskClosable={false} descriptionText={content} {...config} key={key} open closeOnEsc={config.closeOnEsc !== false && i === list.length - 1}`,
        "      {...(single ? { 'data-no-cancel': true } : {})} onClose={() => { onClose?.(); setList(l => l.filter(x => x.key !== key)); }} />",
        '  ))}</>;',
        '  return [api, holder] as const;',
        '}',
    ];
    return `${jsx.replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useMemo', 'useRef'])].join(', ')} } from 'react';`).trimEnd()}\n\n${lines.join('\n')}\n`;
}

/** The wrapper's rules, after the component's own: the mask's colour is the panel's variable, declared again on the wrapper, which holds the panel. */
export function modalRules(template, css, cssVar) {
    const modal = template.modal;
    if (!modal) return css;
    const id = template.id;
    const value = new RegExp(`${cssVar}: ([^;]+);`).exec(css)?.[1];
    const at = modal.place === 'center'
        ? [`.${id}-wrap {\n  align-items: flex-start;\n  justify-content: center;\n  padding-top: 100px;\n}\n`, `.${id}-wrap[data-centered] {\n  align-items: center;\n  padding-top: 0;\n}\n`, `.${id}[data-no-cancel] .${id}-cancelButton {\n  display: none;\n}\n`]
        : [`.${id}-wrap {\n  align-items: stretch;\n  justify-content: flex-end;\n}\n`, `.${id}-wrap[data-placement="left"] {\n  justify-content: flex-start;\n}\n`, `.${id}-wrap[data-placement="top"] {\n  flex-direction: column;\n  justify-content: flex-start;\n}\n`, `.${id}-wrap[data-placement="bottom"] {\n  flex-direction: column;\n  justify-content: flex-end;\n}\n`];
    return [css, `.${id}-wrap {\n  ${cssVar}: ${value};\n  position: fixed;\n  inset: 0;\n  z-index: var(--z-modal);\n  display: flex;\n  overflow: auto;\n  background: var(${cssVar});\n}\n`, ...at, `.${id}-wrap[data-no-mask] {\n  background: transparent;\n}\n`].join('');
}
