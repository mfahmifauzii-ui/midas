// A Form's export is a <form>: its Form Items write their values into it by `name`, start from `initialValues` and take its layout, and a submit that every rule passes
// calls onFinish (antd's Form). A template's `form` marks the Form; `formField` marks the Form Item.
export const FORM_CONTEXT_FILE = `import { createContext } from 'react';

export type FormValues = Record<string, unknown>;

/** A column of the Form's 24 (antd labelCol, wrapperCol). */
export type FormCol = { span?: number; offset?: number };

/** What a Form tells its items, and what they tell it. */
export const FormContext = createContext<{ initial?: FormValues; layout?: 'vertical' | 'horizontal'; labelAlign?: 'left' | 'right'; labelCol?: FormCol; wrapperCol?: FormCol; set: (name: string, value: unknown) => void; get: (name: string) => unknown; subscribe: (listener: (name: string) => void) => () => void } | null>(null);
`;

export const formImports = template => (template.form ? ["import { FormContext, type FormCol, type FormValues } from './formContext';"] : template.formField ? ["import { FormContext, type FormCol } from './formContext';"] : []);
export const formProps = template => (template.form ? ['initialValues', 'onFinish', 'onFinishFailed', 'onValuesChange', 'labelCol', 'wrapperCol'] : template.formField ? ['normalize', 'valuePropName', 'dependencies', 'noStyle', 'labelCol', 'wrapperCol'] : []);
export const formPropLines = template => (template.formField ? ['  normalize?: (value: unknown) => unknown;', "  valuePropName?: string;", '  /** Fields whose change checks this one again. */', '  dependencies?: string[];', '  /** The control alone, with no label or help. */', '  noStyle?: boolean;', '  labelCol?: FormCol;', '  wrapperCol?: FormCol;'] : template.form ? ['  labelCol?: FormCol;', '  wrapperCol?: FormCol;', '  initialValues?: FormValues;', '  onFinish?: (values: FormValues) => void;', '  onFinishFailed?: (info: { values: FormValues }) => void;', '  onValuesChange?: (changed: FormValues, values: FormValues) => void;'] : []);

/** The lines the component starts with; a Form's also takes its props out of the rest. */
export function formStateLines(template, params) {
    if (template.form) {
        params.push(...formProps(template));
        return [
            '  const values = useRef<FormValues>({ ...initialValues });',
            '  const set = (name: string, value: unknown) => { const first = !(name in values.current); if (values.current[name] === value) return; values.current = { ...values.current, [name]: value }; if (!first) onValuesChange?.({ [name]: value }, values.current); if (!first) listeners.current.forEach(l => l(name)); };',
            '  const listeners = useRef(new Set<(name: string) => void>());',
            '  const get = (name: string) => values.current[name];',
            '  const subscribe = (listener: (name: string) => void) => { listeners.current.add(listener); return () => { listeners.current.delete(listener); }; };',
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
        `  const initial = ${name} ? form?.initial?.[${name}] : undefined;`,
        `  const ${children} = initial !== undefined && isValidElement(${children}Prop) ? cloneElement(${children}Prop as ReactElement<Record<string, unknown>>, { ['default' + String(valuePropName ?? (typeof initial === 'boolean' ? 'checked' : 'value')).replace(/^./, c => c.toUpperCase())]: initial }) : ${children}Prop;`,
    ];
}

/** The lines that follow a Form Item's report: the value goes to the form under the item's name. */
export function formReport(template, lines) {
    if (!template.formField) return lines;
    return lines.map(line => line.replace('const report = (value: unknown) => { ', `const report = (value: unknown) => { if (${template.formField.name}) form?.set(${template.formField.name}, normalize ? normalize(value) : value); `));
}

/** The <form>'s own handlers and the context around its items. */
export function formJsx(template, jsx) {
    if (template.formField) return fieldJsx(template, jsx);
    if (!template.form) return jsx;
    const open = '    <form\n';
    const submit = '      onSubmit={(e) => { rest.onSubmit?.(e); const failed = e.defaultPrevented; e.preventDefault(); if (failed) onFinishFailed?.({ values: values.current }); else onFinish?.(values.current); }}\n';
    return jsx
        .replace(open, `    <FormContext.Provider value={{ initial: initialValues, layout: layout === 'horizontal' ? 'horizontal' : 'vertical', labelAlign, labelCol, wrapperCol, set, get, subscribe }}>\n${open}`)
        .replace('      {...rest}\n', `      {...rest}\n      noValidate\n${submit}`)
        .replace('    </form>\n', '    </form>\n    </FormContext.Provider>\n')
        .replace(/(<form[\s\S]*?>\n)([\s\S]*)(    <\/form>)/, (_, head, body, tail) => `${head}      <fieldset disabled={disabled} style={{ display: 'contents' }}>\n${body}      </fieldset>\n${tail}`);
}

/** noStyle and the label and field columns, on the Form Item's own boxes. */
function fieldJsx(template, jsx) {
    const id = template.id;
    const style = (col) => `style={columns.${col} && { flex: '0 0 auto', width: columns.${col}.span === undefined ? undefined : \`\${(columns.${col}.span / 24) * 100}%\`, marginInlineStart: columns.${col}.offset === undefined ? undefined : \`\${(columns.${col}.offset / 24) * 100}%\`, minWidth: 0 }}`;
    return jsx
        .replace('      {...rest}\n', '      data-nostyle={noStyle || undefined}\n      {...rest}\n')
        .replace(`<div className="${id}-labelBox"`, () => `<div className="${id}-labelBox" ${style('label')}`)
        .replace(`<div className="${id}-fieldBox"`, () => `<div className="${id}-fieldBox" ${style('field')}`);
}

export const formFieldCss = template => (template.formField ? `.${template.id}[data-nostyle], .${template.id}[data-nostyle] > .${template.id}-fieldBox, .${template.id}[data-nostyle] .${template.id}-controlBox {\n  display: contents;\n}\n.${template.id}[data-nostyle] > .${template.id}-labelBox, .${template.id}[data-nostyle] > .${template.id}-fieldBox > :not(.${template.id}-controlBox) {\n  display: none;\n}\n` : '');
