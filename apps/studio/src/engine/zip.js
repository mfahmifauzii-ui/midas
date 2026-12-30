// A .zip of text files, stored without compression: enough to hand a component's few source files out as one download.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
});

function crc32(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

/** A record: its fields as [value, byte width] pairs, little-endian. */
function record(fields) {
    const out = new Uint8Array(fields.reduce((sum, [, width]) => sum + width, 0));
    let at = 0;
    for (const [value, width] of fields) for (let i = 0; i < width; i++) out[at++] = (value >>> (8 * i)) & 0xff;
    return out;
}

/**
 * @param {{ name: string, text: string }[]} files
 * @returns {Uint8Array}
 */
export function zipOf(files) {
    const encoder = new TextEncoder(), locals = [], central = [];
    let offset = 0;
    for (const file of files) {
        const name = encoder.encode(file.name), data = encoder.encode(file.text);
        // Version 2.0, UTF-8 names, stored, dated 1980-01-01, then CRC, both sizes and the name's length.
        const shared = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
        const local = record([[0x04034b50, 4], ...shared]);
        central.push(record([[0x02014b50, 4], [20, 2], ...shared, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), name);
        locals.push(local, name, data);
        offset += local.length + name.length + data.length;
    }
    const size = central.reduce((sum, part) => sum + part.length, 0);
    const end = record([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2]]);
    const parts = [...locals, ...central, end];
    const zip = new Uint8Array(offset + size + end.length);
    let at = 0;
    for (const part of parts) { zip.set(part, at); at += part.length; }
    return zip;
}
