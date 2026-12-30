// The last antd props of the export alone, each asked for by a template: `element.nativeInput` (a Checkbox's or Radio's own <input>), `element.editableCard` (Tabs
// onEdit), `element.openKeys` (Menu), `element.controlledOpen` (SubMenu), `element.expandReport` (Table Row). Same shape as extra-props-export.js.

export const GAP_FEATURES = [
    {
        on: t => !!t.element.nativeInput,
        params: ['name', 'required'],
        lines: ["  /** The native input's name, for a plain form post. */", '  name?: string;', '  required?: boolean;'],
        // A click on a label also clicks its input: that second click must not reach the label again.
        jsx: (t, out) => out.replace('      {...rest}\n    >\n', `      {...rest}\n    >\n      <input className="${t.id}-input" type="${t.element.nativeInput}" name={name} required={required} checked={!!checked} disabled={disabled} onChange={() => {}} onClick={(e) => e.stopPropagation()} tabIndex={-1} aria-hidden="true" />\n`),
        css: id => `.${id} {\n  position: relative;\n}\n.${id}-input {\n  position: absolute;\n  opacity: 0;\n  width: 1px;\n  height: 1px;\n  margin: 0;\n  pointer-events: none;\n}\n`,
    },
    {
        on: t => !!t.element.editableCard,
        params: ['onEdit', 'hideAdd'],
        lines: ['  /** antd\'s editable card: a tab\'s close removes it and the button after the tabs adds one; the host changes `items`. */', "  onEdit?: (targetKey: string | undefined, action: 'add' | 'remove') => void;", '  hideAdd?: boolean;'],
        jsx: (t, out) => out
            .replace(/(export type \w+Entry = \{ )/, '$1closable?: boolean; ')
            .replace(/(<\w+ key=\{o\.key\} label=\{o\.label\}[^\n]*?) closable=\{closable\}/, "$1 closable={onEdit ? o.closable !== false : closable} onClose={onEdit ? () => onEdit(o.key, 'remove') : undefined}")
            .replace(/(\{items \?\? \(<>\n[\s\S]*?<\/>\)\}\n)/, `$1          {onEdit && !hideAdd && <button type="button" className="${t.id}-add" aria-label="Add tab" onClick={() => onEdit(undefined, 'add')}>+</button>}\n`),
        css: id => `.${id}-add {\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  padding: 0 var(--md-space8);\n  cursor: pointer;\n}\n`,
    },
    {
        on: t => !!t.element.controlledOpen,
        params: ['open: openProp', 'onOpenChange'],
        lines: ['  open?: boolean;', '  onOpenChange?: (open: boolean) => void;'],
        // An inline sub menu is in the flow: no click elsewhere or Escape folds it.
        jsx: (t, out) => out.replace('    if (!open) return;\n', '    if (!open || inline) return;\n').replace('  }, [open]);', '  }, [open, inline]);').replace('  const [open, setOpen] = useState(defaultOpen);\n', '  const [openLocal, setOpenLocal] = useState(defaultOpen);\n  const open = openProp ?? openLocal;\n  const setOpen = (next: boolean) => { setOpenLocal(next); if (next !== open) onOpenChange?.(next); };\n'),
    },
    {
        on: t => !!t.element.openKeys,
        params: ['openKeys', 'defaultOpenKeys', 'onOpenChange'],
        lines: ['  /** The sub menus that are open. */', '  openKeys?: string[];', '  defaultOpenKeys?: string[];', '  onOpenChange?: (openKeys: string[]) => void;'],
        jsx: (t, out) => out
            .replace(/^( {2}const draw = )/m, "  const [innerOpen, setInnerOpen] = useState<string[]>(defaultOpenKeys ?? []);\n  const opened = openKeys ?? innerOpen;\n  const toggleOpen = (key: string, on: boolean) => { const next = on ? [...opened.filter(k => k !== key), key] : opened.filter(k => k !== key); setInnerOpen(next); onOpenChange?.(next); };\n$1")
            .replace(/(\? <SubMenu key=\{o\.key\} )/, '$1open={opened.includes(o.key)} onOpenChange={(v: boolean) => toggleOpen(o.key, v)} '),
    },
    {
        on: t => !!t.element.expandReport,
        params: ['onExpand'],
        lines: ['  onExpand?: (expanded: boolean) => void;'],
        jsx: (t, out) => out.replace('e.stopPropagation(); setOpen(!open); }}', 'e.stopPropagation(); setOpen(!open); onExpand?.(!open); }}'),
        // A row the data says cannot expand keeps the column and draws no button.
        css: id => `.${id}[data-no-expand] .${id}-expandBox {\n  visibility: hidden;\n}\n`,
    },
];
