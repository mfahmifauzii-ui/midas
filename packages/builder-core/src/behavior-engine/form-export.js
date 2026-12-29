// A Form's export is a <form>: its Form Items write their values into it by `name`, start from `initialValues` and take its layout, and a submit that every rule passes
// calls onFinish (antd's Form). A template's `form` marks the Form; `formField` marks the Form Item.
export const FORM_CONTEXT_FILE = `import { createContext, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type FormValues = Record<string, unknown>;

/** A column of the Form's 24 (antd labelCol, wrapperCol). */
export type FormCol = { span?: number; offset?: number };

/** What a Form tells its items, and what they tell it. A name with dots is a path (\`users.0.first\`). */
export const FormContext = createContext<{ initial?: FormValues; layout?: 'vertical' | 'horizontal'; labelAlign?: 'left' | 'right'; labelCol?: FormCol; wrapperCol?: FormCol; requiredMark?: boolean | 'optional'; epoch: number; initialOf: (name: string) => unknown; fill: (values: FormValues) => void; arrange: (list: string, change: (rows: FormValues[]) => FormValues[]) => void; seed: (values: FormValues) => void; resets: number; set: (name: string, value: unknown) => void; get: (name: string) => unknown; subscribe: (listener: (name: string) => void) => () => void } | null>(null);

export const valueAt = (values: unknown, name: string): unknown => {
  const flat = (values ?? {}) as FormValues;
  return name in flat ? flat[name] : name.split('.').reduce<unknown>((at, key) => (at as FormValues | undefined)?.[key], values);
};

/** The dotted names as objects and lists, as antd's values are. */
export function nestValues(flat: FormValues): FormValues {
  const out: FormValues = {};
  for (const [name, value] of Object.entries(flat)) {
    const path = name.split('.');
    let at = out as Record<string, unknown>;
    // Each container on the way is copied: a value given whole (initialValues) stays the caller's.
    path.slice(0, -1).forEach((key, i) => { const held = at[key]; at = (at[key] = Array.isArray(held) ? [...held] : held ? { ...(held as object) } : /^\\d+$/.test(path[i + 1] as string) ? [] : {}) as Record<string, unknown>; });
    at[path[path.length - 1] as string] = value;
  }
  return out;
}

export type FormApi = { getFieldValue: (name: string) => unknown; getFieldsValue: () => FormValues; setFieldValue: (name: string, value: unknown) => void; setFieldsValue: (values: FormValues) => void; resetFields: () => void; submit: () => void };
export type FormInstance = FormApi & { attach: (api: FormApi) => () => void };

/** antd's Form.useForm: \`const [form] = useForm()\`, then \`<Form form={form}>\`. */
export function useForm(): [FormInstance] {
  const [form] = useState<FormInstance>(() => {
    let api: FormApi | null = null;
    return {
      attach: next => { api = next; return () => { api = null; }; },
      getFieldValue: name => api?.getFieldValue(name),
      getFieldsValue: () => api?.getFieldsValue() ?? {},
      setFieldValue: (name, value) => api?.setFieldValue(name, value),
      setFieldsValue: values => api?.setFieldsValue(values),
      resetFields: () => api?.resetFields(),
      submit: () => api?.submit(),
    };
  });
  return [form];
}

type ListFields = { key: number; name: number }[];
type ListOperation = { add: (value?: unknown) => void; remove: (index: number) => void; move: (from: number, to: number) => void };

const isRow = (value: unknown): value is FormValues => !!value && Object.getPrototypeOf(value) === Object.prototype;
/** A row of a list as the values of its fields. */
const rowValues = (at: string, row: unknown): FormValues => (isRow(row) ? Object.fromEntries(Object.entries(row).map(([k, v]) => [\`\${at}.\${k}\`, v])) : { [at]: row });

/** antd's Form.List: the fields of a list, keyed so each keeps its control. Name an item \`\${name}.\${field.name}.first\`. */
export function FormList({ name, initialValue, children }: { name: string; initialValue?: unknown[]; children: (fields: ListFields, operation: ListOperation) => ReactNode }) {
  const form = useContext(FormContext);
  const next = useRef(0);
  const resets = form?.resets ?? 0;
  const start = () => {
    const given = valueAt(form?.initial, name) as unknown[] | undefined;
    if (!given) initialValue?.forEach((row, i) => form?.seed(rowValues(\`\${name}.\${i}\`, row)));
    return (given ?? initialValue ?? []).map(() => next.current++);
  };
  const [list, setList] = useState(() => ({ resets, keys: start() }));
  // A reset gives the list its first rows again.
  if (list.resets !== resets) setList({ resets, keys: start() });
  // The rows as they are now, so two changes in one event both count.
  const held = useRef(list.keys);
  held.current = list.keys;
  const change = (keys: number[]) => { held.current = keys; setList({ resets, keys }); };
  const rearrange = <T,>(items: T[], from: number, to: number) => { const out = [...items]; out.splice(to, 0, ...out.splice(from, 1)); return out; };
  const operation: ListOperation = {
    add: value => { const at = \`\${name}.\${held.current.length}\`; if (value !== undefined) form?.fill(rowValues(at, value)); change([...held.current, next.current++]); },
    remove: index => { form?.arrange(name, rows => rows.filter((_, i) => i !== index)); change(held.current.filter((_, i) => i !== index)); },
    move: (from, to) => { form?.arrange(name, rows => rearrange(rows, from, to)); change(rearrange(held.current, from, to)); },
  };
  return children(list.keys.map((key, index) => ({ key, name: index })), operation) as never;
}
`;

export const formImports = template => (template.form ? ["import { FormContext, nestValues, valueAt, type FormCol, type FormInstance, type FormValues } from './formContext';"] : template.formField ? ["import { FormContext, type FormCol } from './formContext';"] : []);
export const formProps = template => (template.form ? ['initialValues', 'onFinish', 'onFinishFailed', 'onValuesChange', 'labelCol', 'wrapperCol', 'form', 'onReset', 'scrollToFirstError', 'requiredMark'] : template.formField ? ['normalize', 'valuePropName', 'dependencies', 'noStyle', 'labelCol', 'wrapperCol'] : []);
export const formPropLines = template => (template.formField ? ['  normalize?: (value: unknown) => unknown;', "  valuePropName?: string;", '  /** Fields whose change checks this one again. */', '  dependencies?: string[];', '  /** The control alone, with no label or help. */', '  noStyle?: boolean;', '  labelCol?: FormCol;', '  wrapperCol?: FormCol;'] : template.form ? ['  labelCol?: FormCol;', '  wrapperCol?: FormCol;', '  initialValues?: FormValues;', '  onFinish?: (values: FormValues) => void;', '  onFinishFailed?: (info: { values: FormValues }) => void;', '  onValuesChange?: (changed: FormValues, values: FormValues) => void;', "  /** From \`useForm\`. */", '  form?: FormInstance;', '  onReset?: () => void;', '  scrollToFirstError?: boolean;', "  /** false: no required marks; 'optional': the others say so instead. */", "  requiredMark?: boolean | 'optional';"] : []);

/** The lines the component starts with; a Form's also takes its props out of the rest. */
export function formStateLines(template, params) {
    if (template.form) {
        params.push(...formProps(template));
        return [
            '  const values = useRef<FormValues>({ ...initialValues });',
            '  const overrides = useRef<FormValues>({});',
            '  const [resets, setResets] = useState(0);',
            '  const dropped = useRef(new Set<string>());',
            '  const formRef = useRef<HTMLFormElement | null>(null);',
            '  const [epoch, setEpoch] = useState(0);',
            '  const set = (name: string, value: unknown) => { const first = !(name in values.current); if (values.current[name] === value) return; values.current = { ...values.current, [name]: value }; if (!first) onValuesChange?.(nestValues({ [name]: value }), nestValues(values.current)); if (!first) listeners.current.forEach(l => l(name)); };',
            '  const listeners = useRef(new Set<(name: string) => void>());',
            '  const get = (name: string) => valueAt(values.current, name) ?? valueAt(nestValues(values.current), name);',
            '  const subscribe = (listener: (name: string) => void) => { listeners.current.add(listener); return () => { listeners.current.delete(listener); }; };',
            "  const initialOf = (name: string) => (name in values.current ? values.current[name] : name in overrides.current ? overrides.current[name] : [...dropped.current].some(list => name.startsWith(`${list}.`)) ? undefined : valueAt(initialValues, name));",
            '  const fill = (next: FormValues) => { overrides.current = { ...overrides.current, ...next }; values.current = { ...values.current, ...next }; setEpoch(n => n + 1); Object.keys(next).forEach(name => listeners.current.forEach(l => l(name))); };',
            '  const reset = () => { overrides.current = {}; dropped.current.clear(); values.current = { ...initialValues }; setResets(n => n + 1); setEpoch(n => n + 1); };',
            '  const seed = (next: FormValues) => { values.current = { ...next, ...values.current }; };',
            '  // A list whose rows moved: its values follow their rows.',
            '  const arrange = (list: string, change: (rows: FormValues[]) => FormValues[]) => {',
            "    const rows: FormValues[] = [];",
            '    // Rows given whole (initialValues) are spread into their fields first.',
            '    const whole = values.current[list];',
            "    if (Array.isArray(whole)) { delete values.current[list]; whole.forEach((row, i) => { for (const [key, value] of Object.entries(row && Object.getPrototypeOf(row) === Object.prototype ? row as FormValues : { '': row })) { const at = key ? `${list}.${i}.${key}` : `${list}.${i}`; if (!(at in values.current)) values.current[at] = value; } }); }",
            "    for (const [name, value] of Object.entries(values.current)) { if (!name.startsWith(`${list}.`)) continue; const [index, ...rest] = name.slice(list.length + 1).split('.'); (rows[Number(index)] ??= {})[rest.join('.')] = value; delete values.current[name]; delete overrides.current[name]; }",
            "    change(Array.from(rows, row => row ?? {})).forEach((row, i) => { for (const [rest, value] of Object.entries(row)) values.current[rest ? `${list}.${i}.${rest}` : `${list}.${i}`] = value; });",
            '    dropped.current.add(list);',
            '    onValuesChange?.(nestValues(values.current), nestValues(values.current));',
            '  };',
            "  useEffect(() => form?.attach({ getFieldValue: get, getFieldsValue: () => nestValues(values.current), setFieldValue: (name, value) => fill({ [name]: value }), setFieldsValue: fill, resetFields: reset, submit: () => formRef.current?.requestSubmit() }));",
        ];
    }
    if (!template.formField) return [];
    const { name, children } = template.formField;
    params.push(...formProps(template));
    for (const prop of ['layout', 'labelAlign']) {
        const at = params.findIndex(x => x.startsWith(`${prop} = `));
        if (at >= 0) params[at] = `${prop}: ${prop}Prop`;
    }
    return [
        '  const form = useContext(FormContext);',
        `  const layout = layoutProp ?? form?.layout ?? 'vertical';`,
        `  const labelAlign = labelAlignProp ?? form?.labelAlign ?? 'left';`,
        '  const columns = { label: labelCol ?? form?.labelCol, field: wrapperCol ?? form?.wrapperCol };',
        `  const initial = ${name} ? form?.initialOf(${name}) : undefined;`,
        `  const ${children} = form && ${name} && isValidElement(${children}Prop) ? cloneElement(${children}Prop as ReactElement<Record<string, unknown>>, { key: form.epoch, ...(initial !== undefined && { ['default' + String(valuePropName ?? (typeof initial === 'boolean' ? 'checked' : 'value')).replace(/^./, c => c.toUpperCase())]: initial }) }) : ${children}Prop;`,
    ];
}

/** The lines that follow a Form Item's report: the value goes to the form under the item's name. */
export function formReport(template, lines) {
    if (!template.formField) return lines;
    // A reset or a set value checks nothing until the control changes again.
    const forget = lines.some(line => line.includes('const [checked, setChecked]')) ? ['  useEffect(() => { setChecked(null); started.current = false; held.current = undefined; }, [form?.epoch]);'] : [];
    return [...lines, ...forget].map(line => line.replace('const report = (value: unknown) => { ', `const report = (value: unknown) => { if (${template.formField.name}) form?.set(${template.formField.name}, normalize ? normalize(value) : value); `));
}

/** The <form>'s own handlers and the context around its items. */
export function formJsx(template, jsx) {
    if (template.formField) return fieldJsx(template, jsx);
    if (!template.form) return jsx;
    const open = '    <form\n';
    const submit = [
        '      onSubmit={(e) => { rest.onSubmit?.(e); const failed = e.defaultPrevented; e.preventDefault(); if (failed) { onFinishFailed?.({ values: nestValues(values.current) }); if (scrollToFirstError) setTimeout(() => formRef.current?.querySelector(\'[data-is-error]\')?.scrollIntoView({ block: \'nearest\', behavior: \'smooth\' }), 0); } else onFinish?.(nestValues(values.current)); }}',
        '      onReset={(e) => { e.preventDefault(); reset(); onReset?.(); }}',
    ].join('\n') + '\n';
    return jsx
        .replace('      ref={ref}\n', "      ref={(node) => { formRef.current = node; if (typeof ref === 'function') ref(node); else if (ref) ref.current = node; }}\n")
        .replace(open, `    <FormContext.Provider value={{ layout: layout === 'horizontal' ? 'horizontal' : 'vertical', labelAlign, labelCol, wrapperCol, requiredMark, epoch, initial: initialValues, initialOf, fill, arrange, seed, resets, set, get, subscribe }}>\n${open}`)
        .replace('      {...rest}\n', `      {...rest}\n      noValidate\n${submit}`)
        .replace('    </form>\n', '    </form>\n    </FormContext.Provider>\n')
        .replace(/(<form[\s\S]*?>\n)([\s\S]*)(    <\/form>)/, (_, head, body, tail) => `${head}      <fieldset disabled={disabled} style={{ display: 'contents' }}>\n${body}      </fieldset>\n${tail}`);
}

/** noStyle and the label and field columns, on the Form Item's own boxes. */
function fieldJsx(template, jsx) {
    const id = template.id;
    const style = (col) => `style={columns.${col} && { flex: '0 0 auto', width: columns.${col}.span === undefined ? undefined : \`\${(columns.${col}.span / 24) * 100}%\`, marginInlineStart: columns.${col}.offset === undefined ? undefined : \`\${(columns.${col}.offset / 24) * 100}%\`, minWidth: 0 }}`;
    // The Form says whether required marks show, or whether the others are called optional (the stylesheet draws both).
    return jsx
        .replace('      {...rest}\n', "      data-mark={form?.requiredMark === false ? 'none' : form?.requiredMark === 'optional' ? 'optional' : undefined}\n      data-unmarked={required !== true || undefined}\n      {...rest}\n")
        .replace('      {...rest}\n', '      data-nostyle={noStyle || undefined}\n      {...rest}\n')
        .replace(`<div className="${id}-labelBox"`, () => `<div className="${id}-labelBox" ${style('label')}`)
        .replace(`<div className="${id}-fieldBox"`, () => `<div className="${id}-fieldBox" ${style('field')}`);
}

export const formFieldCss = template => (template.formField ? `.${template.id}[data-mark] .${template.id}-requiredMark {\n  display: none;\n}\n.${template.id}[data-mark='optional'][data-unmarked] .${template.id}-label::after {\n  content: ' (optional)';\n  opacity: 0.45;\n}\n.${template.id}[data-nostyle], .${template.id}[data-nostyle] > .${template.id}-fieldBox, .${template.id}[data-nostyle] .${template.id}-controlBox {\n  display: contents;\n}\n.${template.id}[data-nostyle] > .${template.id}-labelBox, .${template.id}[data-nostyle] > .${template.id}-fieldBox > :not(.${template.id}-controlBox) {\n  display: none;\n}\n` : '');

/** The Form file also hands out antd's useForm and Form.List. */
export const formExports = template => (template.form ? ["export { useForm, FormList } from './formContext';", ''] : []);
