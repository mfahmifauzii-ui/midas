// OPFS scratch tile pager for large raster documents with LRU eviction and in-memory fallback.
// Format-agnostic: stores raw Uint8Array tile buffers keyed by `${layerId}:${tx}:${ty}`.

const DEFAULT_MAX_BYTES = 128 * 1024 * 1024; // 128 MB in-RAM budget before spilling to OPFS

export function tileKey(layerId, tx, ty) {
    return `${layerId}:${tx}:${ty}`;
}

export class ScratchTilePager {
    /**
     * @param {{ maxRamBytes?: number, opfsRoot?: any }} [opts]
     */
    constructor(opts = {}) {
        this.maxRamBytes = opts.maxRamBytes ?? DEFAULT_MAX_BYTES;
        this.opfsRoot = opts.opfsRoot ?? null;
        this.ram = new Map(); // key -> Uint8Array (insertion order = LRU order)
        this.ramBytes = 0;
        this.spilled = new Map(); // key -> number (byteLength)
    }

    async init() {
        if (this.opfsRoot) return true;
        try {
            if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
                const root = await navigator.storage.getDirectory();
                this.opfsRoot = await root.getDirectoryHandle('midas-scratch-tiles', { create: true });
                return true;
            }
        } catch { /* fall back to in-memory only */ }
        return false;
    }

    /** Stores a tile buffer, spilling the oldest RAM tiles to OPFS when over budget. */
    async put(key, bytes) {
        const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        if (this.ram.has(key)) {
            this.ramBytes -= this.ram.get(key).byteLength;
            this.ram.delete(key);
        }
        this.ram.set(key, buf);
        this.ramBytes += buf.byteLength;
        this.spilled.delete(key);
        await this._evictIfNeeded();
    }

    /** Retrieves a tile buffer from RAM or hydrates it back from OPFS. */
    async get(key) {
        if (this.ram.has(key)) {
            const buf = this.ram.get(key);
            // Touch for LRU
            this.ram.delete(key);
            this.ram.set(key, buf);
            return buf;
        }
        if (this.spilled.has(key) && this.opfsRoot) {
            const fh = await this.opfsRoot.getFileHandle(this._safeName(key));
            const file = await fh.getFile();
            const buf = new Uint8Array(await file.arrayBuffer());
            await this.put(key, buf);
            return buf;
        }
        return null;
    }

    /** Removes a tile from both RAM and OPFS. */
    async delete(key) {
        if (this.ram.has(key)) {
            this.ramBytes -= this.ram.get(key).byteLength;
            this.ram.delete(key);
        }
        if (this.spilled.delete(key) && this.opfsRoot) {
            try { await this.opfsRoot.removeEntry(this._safeName(key)); } catch { /* ignore */ }
        }
    }

    stats() {
        return {
            ramTiles: this.ram.size,
            ramBytes: this.ramBytes,
            spilledTiles: this.spilled.size,
            maxRamBytes: this.maxRamBytes,
            hasOpfs: !!this.opfsRoot,
        };
    }

    async clear() {
        this.ram.clear();
        this.ramBytes = 0;
        const keys = [...this.spilled.keys()];
        this.spilled.clear();
        if (this.opfsRoot) {
            for (const k of keys) {
                try { await this.opfsRoot.removeEntry(this._safeName(k)); } catch { /* ignore */ }
            }
        }
    }

    _safeName(key) {
        return `${String(key).replace(/[^a-zA-Z0-9._-]/g, '_')}.tile`;
    }

    async _evictIfNeeded() {
        while (this.ramBytes > this.maxRamBytes && this.ram.size > 1) {
            const [oldestKey, oldestBuf] = this.ram.entries().next().value;
            this.ram.delete(oldestKey);
            this.ramBytes -= oldestBuf.byteLength;
            if (this.opfsRoot) {
                const fh = await this.opfsRoot.getFileHandle(this._safeName(oldestKey), { create: true });
                const wr = await fh.createWritable();
                await wr.write(oldestBuf);
                await wr.close();
                this.spilled.set(oldestKey, oldestBuf.byteLength);
            }
        }
    }
}
