// antd props only the export takes, each asked for by the template: `element.autoSpace` names the label antd's autoInsertSpace spaces (two Chinese characters),
// `element.picture` the image prop that gets alt and onError, a side panel (`modal.place`) takes `extra` at the end of its header, `element.nests` wraps content the
// root overlays while its `spinning` holds (with its own `indicator`), `element.lineWidths` names the text lines antd's title.width and paragraph.width size, and
// `element.strokeParts` the parts a line's strokeWidth sizes.
const extraOf = template => template.modal?.place === 'side';

export const codeParamsOf = template => [
    ...(template.element.autoSpace ? ['autoInsertSpace = true'] : []),
    ...(template.element.picture ? ['alt', 'onError'] : []),
    ...(extraOf(template) ? ['extra'] : []),
    ...(template.element.nests ? ['indicator', 'children'] : []),
    ...(template.element.lineWidths ? ['titleWidth', 'paragraphWidth'] : []),
    ...(template.element.strokeParts ? ['strokeWidth'] : []),
    ...(template.element.ownHref ? ['href'] : []),
];

export const codePropNamesOf = template => codeParamsOf(template).map(p => p.split(' ')[0]);

export const codePropLinesOf = template => [
    ...(template.element.autoSpace ? ["  /** antd's autoInsertSpace: a space between a label's two Chinese characters. */", '  autoInsertSpace?: boolean;'] : []),
    ...(template.element.picture ? ['  alt?: string;', '  /** The picture did not load. */', '  onError?: () => void;'] : []),
    ...(extraOf(template) ? ['  extra?: ReactNode;'] : []),
    ...(template.element.nests ? ["  /** antd's indicator: drawn in place of the built-in one. */", '  indicator?: ReactNode;', "  /** The content the spinner covers while spinning. */", '  children?: ReactNode;'] : []),
    ...(template.element.lineWidths ? ['  titleWidth?: number | string;', "  /** One width is the last line's, a list is each line's. */", '  paragraphWidth?: number | string | (number | string)[];'] : []),
    ...(template.element.ownHref ? ['  href?: string;'] : []),
    ...(template.element.strokeParts ? ["  /** A line's thickness in pixels. */", '  strokeWidth?: number;'] : []),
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
    const { nests, lineWidths, strokeParts, ownHref } = template.element;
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
export function codePropRules(template, css) {
    if (!template.element.nests) return css;
    const id = template.id;
    return [css,
        `.${id}-nested {\n  position: relative;\n}\n`,
        `.${id}-nested > .${id} {\n  position: absolute;\n  inset: 0;\n  z-index: 1;\n  margin: auto;\n  width: max-content;\n  height: max-content;\n}\n`,
        `.${id}-content[data-spinning] {\n  opacity: 0.5;\n  pointer-events: none;\n  user-select: none;\n}\n`,
        `.${id}[data-indicator] > [class$="Box"] {\n  display: none;\n}\n`].join('\n');
}
