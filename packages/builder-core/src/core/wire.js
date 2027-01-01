// Compact binary codec matching crates/midas-core/src/wire.rs (zero JSON in the hot path).
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const TARGETS = ['doc', 'page', 'node', 'variable', 'collection'];
const LISTS = ['pages', 'nodes', 'variables', 'collections'];

class Writer {
    constructor(cap = 128) {
        this.buf = new Uint8Array(cap);
        this.view = new DataView(this.buf.buffer);
        this.at = 0;
    }
    grow(need) {
        if (this.at + need <= this.buf.length) return;
        let cap = this.buf.length * 2;
        while (cap < this.at + need) cap *= 2;
        const next = new Uint8Array(cap);
        next.set(this.buf);
        this.buf = next;
        this.view = new DataView(this.buf.buffer);
    }
    u8(v) { this.grow(1); this.buf[this.at++] = v; }
    u32(v) { this.grow(4); this.view.setUint32(this.at, v, true); this.at += 4; }
    f64(v) { this.grow(8); this.view.setFloat64(this.at, v, true); this.at += 8; }
    str(s) {
        const bytes = encoder.encode(s);
        this.u32(bytes.length);
        this.grow(bytes.length);
        this.buf.set(bytes, this.at);
        this.at += bytes.length;
    }
    optStr(s) { if (s == null) this.u8(0); else { this.u8(1); this.str(s); } }
    optIndex(v) { if (v == null) this.u8(0); else { this.u8(1); this.u32(v); } }
    target(t) {
        const kind = TARGETS.indexOf(t[0]);
        this.u8(kind);
        if (kind > 0) this.str(t[1]);
    }
    list(l) {
        const kind = LISTS.indexOf(l[0]);
        this.u8(kind);
        if (kind === 1) this.str(l[1]);
    }
    path(p) {
        this.u32(p.length);
        for (const k of p) {
            if (typeof k === 'number') { this.u8(1); this.u32(k); }
            else { this.u8(0); this.str(k); }
        }
    }
    value(v) {
        if (v === null || v === undefined) { this.u8(0); return; }
        const t = typeof v;
        if (t === 'boolean') { this.u8(v ? 2 : 1); return; }
        if (t === 'number') { this.u8(3); this.f64(v); return; }
        if (t === 'string') { this.u8(4); this.str(v); return; }
        if (Array.isArray(v)) {
            this.u8(6);
            this.u32(v.length);
            for (const item of v) this.value(item);
            return;
        }
        const keys = Object.keys(v).filter(k => v[k] !== undefined);
        this.u8(7);
        this.u32(keys.length);
        for (const k of keys) { this.str(k); this.value(v[k]); }
    }
    finish() { return this.buf.subarray(0, this.at); }
}

class Reader {
    constructor(bytes) {
        this.buf = bytes;
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        this.at = 0;
    }
    u8() { return this.buf[this.at++]; }
    u32() { const v = this.view.getUint32(this.at, true); this.at += 4; return v; }
    f64() { const v = this.view.getFloat64(this.at, true); this.at += 8; return v; }
    str() {
        const len = this.u32();
        const s = decoder.decode(this.buf.subarray(this.at, this.at + len));
        this.at += len;
        return s;
    }
    target() {
        const kind = this.u8();
        return kind === 0 ? ['doc'] : [TARGETS[kind], this.str()];
    }
    list() {
        const kind = this.u8();
        return kind === 1 ? ['nodes', this.str()] : [LISTS[kind]];
    }
    path() {
        const len = this.u32();
        const out = new Array(len);
        for (let i = 0; i < len; i++) out[i] = this.u8() === 0 ? this.str() : this.u32();
        return out;
    }
    value() {
        const tag = this.u8();
        if (tag === 0) return null;
        if (tag === 1) return false;
        if (tag === 2) return true;
        if (tag === 3) return this.f64();
        if (tag === 4) return this.str();
        if (tag === 5) {
            const len = this.u32();
            const units = new Uint16Array(len);
            for (let i = 0; i < len; i++) { units[i] = this.view.getUint16(this.at, true); this.at += 2; }
            return String.fromCharCode(...units);
        }
        if (tag === 6) {
            const len = this.u32();
            const out = new Array(len);
            for (let i = 0; i < len; i++) out[i] = this.value();
            return out;
        }
        const len = this.u32();
        const obj = {};
        for (let i = 0; i < len; i++) {
            const k = this.str();
            obj[k] = this.value();
        }
        return obj;
    }
}

/** @param {any[]} commands */
export function encodeCommands(commands) {
    const w = new Writer(commands.length * 24 + 4);
    w.u32(commands.length);
    for (const c of commands) {
        if (c.op === 'set') { w.u8(0); w.target(c.on); w.path(c.path); w.value(c.value); }
        else if (c.op === 'remove') { w.u8(1); w.target(c.on); w.path(c.path); }
        else if (c.op === 'insert') { w.u8(2); w.list(c.list); w.optIndex(c.index); w.value(c.value); }
        else if (c.op === 'delete') { w.u8(3); w.list(c.list); w.str(c.id); }
        else if (c.op === 'reorder') { w.u8(4); w.list(c.list); w.str(c.id); w.u32(c.index); }
        else if (c.op === 'move') { w.u8(5); w.str(c.id); w.optStr(c.parent); w.optStr(c.page); w.optIndex(c.index); }
        else throw new Error(`wire: unknown command op "${c.op}"`);
    }
    return w.finish();
}

/** @param {Uint8Array} bytes @returns {import('./mirror.js').DiffOp[]} */
export function decodeDiff(bytes) {
    const r = new Reader(bytes);
    const len = r.u32();
    const out = new Array(len);
    for (let i = 0; i < len; i++) {
        const tag = r.u8();
        if (tag === 0) {
            const on = r.target(), path = r.path(), value = r.value(), bt = r.u8();
            const op = { op: 'set', on, path, value };
            if (bt === 1) op.before = null;
            else if (bt === 2) op.before = r.str();
            out[i] = op;
        }
        else if (tag === 1) out[i] = { op: 'remove', on: r.target(), path: r.path() };
        else if (tag === 2) out[i] = { op: 'insert', list: r.list(), index: r.u32(), value: r.value() };
        else if (tag === 3) out[i] = { op: 'delete', list: r.list(), id: r.str(), index: r.u32() };
        else if (tag === 4) out[i] = { op: 'reorder', list: r.list(), id: r.str(), index: r.u32() };
        else throw new Error(`wire: unknown op tag ${tag}`);
    }
    return out;
}
