// antd props only the export takes, each asked for by the template: `element.autoSpace` names the label antd's autoInsertSpace spaces (two Chinese characters),
// `element.picture` the image prop that gets alt and onError, and a side panel (`modal.place`) takes `extra` at the end of its header.
const extraOf = template => template.modal?.place === 'side';

export const codeParamsOf = template => [
    ...(template.element.autoSpace ? ['autoInsertSpace = true'] : []),
    ...(template.element.picture ? ['alt', 'onError'] : []),
    ...(extraOf(template) ? ['extra'] : []),
];

export const codePropNamesOf = template => codeParamsOf(template).map(p => p.split(' ')[0]);

export const codePropLinesOf = template => [
    ...(template.element.autoSpace ? ["  /** antd's autoInsertSpace: a space between a label's two Chinese characters. */", '  autoInsertSpace?: boolean;'] : []),
    ...(template.element.picture ? ['  alt?: string;', '  /** The picture did not load. */', '  onError?: () => void;'] : []),
    ...(extraOf(template) ? ['  extra?: ReactNode;'] : []),
];

export function codePropsJsx(template, jsx) {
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
    if (extraOf(template)) out = out.replace(`        {(closable === true) && <div className="${id}-closer"`, `        {extra !== undefined && <div className="${id}-extra">{extra}</div>}\n$&`);
    return out;
}
