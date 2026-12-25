// A file upload in Play. The root says it takes files (`data-upload-root`, `-multiple`, `-accept`), its drop area is `data-upload-area` and the box of its cards is
// `data-upload`. A picked or dropped file becomes a copy of a card the box holds (its first text the name, its second the size); without Multiple it replaces the cards there. Nothing is sent anywhere. Nothing here names a template. Pure over element-like objects.

const UNITS = ['B', 'KB', 'MB', 'GB'];

function sizeText(bytes) {
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < UNITS.length - 1) { value /= 1024; unit++; }
    return `${unit < 2 ? Math.round(value) : Number(value.toFixed(1))} ${UNITS[unit]}`;
}

/** The elements with text of their own, in order. */
const textsOf = card => Array.from(card.querySelectorAll('*')).filter(el => el.children.length === 0 && (el.textContent ?? '').trim() !== '');

/** Whether a file is one the `accept` list names: `.ext`, a MIME type or a `type/*` family. An empty list takes every file. */
export function accepts(file, accept) {
    const list = accept.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const name = String(file.name).toLowerCase();
    const type = String(file.type ?? '').toLowerCase();
    return list.length === 0 || list.some(a => (a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : type === a));
}

/** The enabled upload that holds the drop area under `target`, or null. */
function uploadAt(target) {
    const root = target?.closest?.('[data-upload-area]')?.closest('[data-upload-root]');
    return root && !root.hasAttribute('disabled') ? root : null;
}

/**
 * The file dialog a click on `target` asks for.
 * @param {any} target the clicked element
 * @returns {{ multiple: boolean, accept: string, directory: boolean } | null}
 */
export function uploadPicker(target) {
    const root = uploadAt(target);
    // A directory upload (`data-upload-directory`, antd's directory) picks a folder and takes every file in it.
    const directory = root?.hasAttribute('data-upload-directory') ?? false;
    return root ? { multiple: directory || root.hasAttribute('data-upload-multiple'), accept: root.getAttribute('data-upload-accept') ?? '', directory } : null;
}

/**
 * Files picked for, or dropped on, a drop area.
 * @param {any} target the clicked or dropped-on element
 * @param {Array<{ name: string, size: number, type?: string }>} files
 * @returns {boolean} whether a card was made
 */
export function uploadFiles(target, files) {
    const root = uploadAt(target);
    const box = root?.querySelector('[data-upload]');
    if (!box) return false;
    // A card closed by its remove icon stays in the box, hidden, so there is still one to copy.
    const proto = box.children[box.children.length - 1]?.cloneNode(true);
    const multiple = root.hasAttribute('data-upload-multiple') || root.hasAttribute('data-upload-directory');
    const taken = Array.from(files).filter(f => accepts(f, root.getAttribute('data-upload-accept') ?? '')).slice(0, multiple ? undefined : 1);
    if (!proto || taken.length === 0) return false;
    if (!multiple) for (const c of Array.from(box.children)) c.remove();
    for (const file of taken) {
        const card = proto.cloneNode(true);
        card.removeAttribute('data-dismissed');
        card.style.removeProperty('display');
        const [name, size] = textsOf(card);
        if (name) name.textContent = file.name;
        if (size) size.textContent = sizeText(file.size);
        box.appendChild(card);
    }
    // antd's maxCount: the list keeps the last files.
    const max = Number(root.getAttribute('data-upload-max'));
    if (max > 0) for (const c of Array.from(box.children).slice(0, -max)) c.remove();
    return true;
}
