// File System Access API (FSAA) helper for linking local `.midas` project folders.
// Always preserves the `.midas` extension and degrades cleanly on unsupported browsers.

export function isFsaaSupported(win = typeof window !== 'undefined' ? window : null) {
    return !!win && typeof win.showDirectoryPicker === 'function';
}

export async function pickLinkedFolder(win = typeof window !== 'undefined' ? window : null) {
    if (!isFsaaSupported(win)) {
        throw new Error('Local folder linking requires a browser with File System Access API support.');
    }
    return win.showDirectoryPicker({ mode: 'readwrite' });
}

export async function listMidasFiles(dirHandle) {
    const files = [];
    if (!dirHandle || typeof dirHandle.values !== 'function') return files;
    for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file' && entry.name.endsWith('.midas')) {
            files.push({ name: entry.name, handle: entry });
        }
    }
    return files.sort((a, b) => a.name.localeCompare(b.name));
}

export async function readMidasFile(dirHandle, name) {
    if (!String(name).endsWith('.midas')) {
        throw new Error('Only .midas files are supported in linked folders.');
    }
    const fh = await dirHandle.getFileHandle(name);
    const file = await fh.getFile();
    return file.text();
}

export async function writeMidasFile(dirHandle, name, content) {
    if (!String(name).endsWith('.midas')) {
        throw new Error('Linked folder writes must use the .midas extension.');
    }
    const fh = await dirHandle.getFileHandle(name, { create: true });
    const wr = await fh.createWritable();
    await wr.write(content);
    await wr.close();
    return { name, bytes: typeof content === 'string' ? content.length : content.byteLength };
}
