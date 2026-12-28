// An Upload's React export holds its list as antd's Upload: the files picked become entries (uploading, done or error) drawn as Upload Items, `fileList` given keeps the
// list the host's, `beforeUpload` may keep a file from being sent, and `action` or `customRequest` sends it. Without the Upload Item's binding the host draws the items.

/**
 * What the export needs to draw the list from data, or null.
 * @param {any} template
 * @param {any} binding
 * @param {any} variables
 * @param {((templateId: string) => any) | undefined} bindingOf
 * @param {{ registry: Map<string, any>, componentNameOf: (t: any) => string, modeNamed: (c: any, name: string) => any }} tools
 */
export function uploadExportOf(template, binding, variables, bindingOf, tools, itemPartOf) {
    const slot = (template.slots ?? []).find(s => s.upload !== undefined);
    if (!slot) return null;
    const item = itemPartOf(template, binding, variables, bindingOf, tools, slot.id);
    if (!item) return null;
    const progress = tools.registry.get('antd-progress');
    return { prop: slot.id, item, progress: progress && bindingOf?.(progress.id) ? tools.componentNameOf(progress) : null, maxCount: slot.upload.maxCount };
}

const EXTRA = ['defaultFileList', 'onChange', 'beforeUpload', 'action', 'method', 'headers', 'withCredentials', 'data', 'name', 'customRequest', 'onRemove', 'onPreview', 'onDownload'];

const propLines = name => [
    `  defaultFileList?: ${name}File[];`,
    `  onChange?: (info: { file: ${name}File; fileList: ${name}File[] }) => void;`,
    "  /** false keeps the file in the list and does not send it. */",
    '  beforeUpload?: (file: File, fileList: File[]) => boolean | void | Promise<boolean | void>;',
    '  action?: string;',
    '  method?: string;',
    '  headers?: Record<string, string>;',
    '  withCredentials?: boolean;',
    '  data?: Record<string, string>;',
    '  /** The field the file is sent under. */',
    '  name?: string;',
    '  customRequest?: (options: { file: File; onProgress: (e: { percent: number }) => void; onSuccess: (response?: unknown) => void; onError: () => void }) => void;',
    `  onRemove?: (file: ${name}File) => boolean | void | Promise<boolean | void>;`,
    `  onPreview?: (file: ${name}File) => void;`,
    `  onDownload?: (file: ${name}File) => void;`,
];

function stateLines(name, plan) {
    const { item, progress, maxCount } = plan;
    return [
        `  const [innerFiles, setInnerFiles] = useState<${name}File[]>(defaultFileList ?? []);`,
        // Data is a list of entries (each has a uid); anything else given is the host's own items.
        `  const given = Array.isArray(fileListProp) && (fileListProp as unknown[]).every(f => !!f && typeof f === 'object' && 'uid' in f) ? (fileListProp as ${name}File[]) : undefined;`,
        '  const files = given ?? innerFiles;',
        '  const filesRef = useRef(files);',
        '  filesRef.current = files;',
        '  const [refused, setRefused] = useState(0);',
        `  const change = (file: ${name}File, next: ${name}File[]) => { filesRef.current = next; setInnerFiles(next); onChange?.({ file, fileList: next }); };`,
        `  const patch = (uid: string, part: Partial<${name}File>) => { if (!filesRef.current.some(f => f.uid === uid)) return; const next = filesRef.current.map(f => (f.uid === uid ? { ...f, ...part } : f)); change(next.find(f => f.uid === uid)!, next); };`,
        `  const send = (uid: string, file: File) => {`,
        "    const options = { file, onProgress: (e: { percent: number }) => patch(uid, { percent: e.percent }), onSuccess: (response?: unknown) => patch(uid, { status: 'done', percent: 100, response }), onError: () => patch(uid, { status: 'error' }) };",
        '    if (customRequest) { customRequest(options); return; }',
        '    if (!action) { options.onSuccess(); return; }',
        '    const xhr = new XMLHttpRequest(), body = new FormData();',
        '    for (const [key, value] of Object.entries(data ?? {})) body.append(key, value);',
        "    body.append(name ?? 'file', file);",
        "    xhr.open(method ?? 'post', action);",
        '    xhr.withCredentials = withCredentials ?? false;',
        '    for (const [key, value] of Object.entries(headers ?? {})) xhr.setRequestHeader(key, value);',
        '    xhr.upload.onprogress = (e) => { if (e.total) options.onProgress({ percent: (e.loaded / e.total) * 100 }); };',
        '    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? options.onSuccess(xhr.responseText) : options.onError());',
        '    xhr.onerror = () => options.onError();',
        '    xhr.send(body);',
        '  };',
        '  const addFiles = async (picked: File[]) => {',
        '    for (const file of picked) {',
        '      const ok = await beforeUpload?.(file, picked);',
        `      const entry: ${name}File = { uid: Math.random().toString(36).slice(2), name: file.name, status: ok === false ? undefined : 'uploading', originFileObj: file };`,
        `      const next = [...filesRef.current, entry];`,
        maxCount === undefined ? '      change(entry, next);' : `      change(entry, ${maxCount} > 0 ? next.slice(-${maxCount}) : next);`,
        '      if (ok !== false) send(entry.uid, file);',
        '    }',
        '  };',
        `  const remove = async (file: ${name}File) => {`,
        // The item took itself out; a refusal draws it again.
        '    if ((await onRemove?.(file)) === false) { setRefused(n => n + 1); return; }',
        "    change({ ...file, status: 'removed' }, filesRef.current.filter(f => f.uid !== file.uid));",
        '  };',
        `  const ${plan.prop} = given === undefined && (fileListProp !== undefined || files.length === 0) ? (fileListProp as ReactNode) : files.map(f => (`,
        `    <${item.name} key={\`\${f.uid}-\${refused}\`} fileName={f.name} status={f.status === 'removed' ? 'done' : f.status ?? 'done'} thumbUrl={f.thumbUrl ?? f.url} onClose={() => { void remove(f); }} onPreview={() => onPreview?.(f)} onDownload={() => onDownload?.(f)}${item.passed}>`,
        ...(progress ? [`      {f.status === 'uploading' && <${progress} percent={Math.round(f.percent ?? 0)} showInfo={false} />}`] : []),
        `    </${item.name}>`,
        '  ));',
    ];
}

export function uploadExportJsx(jsx, plan) {
    if (!plan) return jsx;
    const name = /export const (\w+) = forwardRef/.exec(jsx)?.[1];
    const { prop, item, progress } = plan;
    const imports = [item.name, ...(progress ? [progress] : [])].map(n => `import { ${n} } from './${n}';`);
    const maps = Object.keys(item.maps).length ? [`const FOLLOW_${item.id}: Record<string, Record<string, string | undefined>> = ${JSON.stringify(item.maps)};`] : [];
    const type = `export type ${name}File = { uid: string; name: string; status?: 'uploading' | 'done' | 'error' | 'removed'; percent?: number; url?: string; thumbUrl?: string; originFileObj?: File; response?: unknown };`;
    return jsx
        .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useRef'])].join(', ')} } from 'react';`)
        .replace(`import './${name}.css';`, [`import './${name}.css';`, ...imports, ...maps].join('\n'))
        .replace(`export type ${name}Props = `, `${type}\nexport type ${name}Props = `)
        .replace(/(Omit<HTMLAttributes<\w+(?:\['\w+'\])?>, )/, "$1'onChange' | ")
        .replace(`  ${prop}?: ReactNode;`, [`  ${prop}?: ${name}File[] | ReactNode;`, ...propLines(name)].join('\n'))
        .replace(new RegExp(`(function ${name}\\(\\{[^\\n]*?, )${prop}, `), `$1${prop}: ${prop}Prop, `)
        .replace(new RegExp(`(function ${name}\\(\\{[^\\n]*?, )className, `), `$1${EXTRA.join(', ')}, className, `)
        .replace('  const takeFiles = ', `${stateLines(name, plan).join('\n')}\n  const takeFiles = `)
        .replace('onFiles?.(files);', '{ onFiles?.(files); void addFiles(files); }');
}
