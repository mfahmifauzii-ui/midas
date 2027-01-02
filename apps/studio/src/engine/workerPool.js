// Lazy 6-worker WASM pool matching the 6 heavy studio lanes:
// raster, vector, export, layout, ml, io.
// Workers are only spawned on first use and fall back cleanly to inline handlers in tests/non-Worker runtimes.

export const WORKER_LANES = ['raster', 'vector', 'export', 'layout', 'ml', 'io'];

export class LazyWasmWorkerPool {
    /**
     * @param {{ scripts?: Record<string, string>, createWorker?: (url: string, lane: string) => any, fallback?: (lane: string, task: string, payload: any) => any }} [opts]
     */
    constructor(opts = {}) {
        this.scripts = opts.scripts || {};
        this.createWorker = opts.createWorker || (u => new Worker(u, { type: 'module' }));
        this.fallback = opts.fallback || null;
        this.workers = new Map(); // lane -> Worker
        this.pending = new Map(); // id -> { resolve, reject }
        this._seq = 1;
    }

    activeLanes() {
        return [...this.workers.keys()];
    }

    _getOrSpawn(lane) {
        if (!WORKER_LANES.includes(lane)) {
            throw new Error(`Unknown worker lane: ${lane}`);
        }
        if (this.workers.has(lane)) return this.workers.get(lane);
        const url = this.scripts[lane];
        if (!url) return null;
        const w = this.createWorker(url, lane);
        w.addEventListener?.('message', ev => {
            const { id, result, error } = ev.data || {};
            const job = this.pending.get(id);
            if (!job) return;
            this.pending.delete(id);
            if (error) job.reject(new Error(error));
            else job.resolve(result);
        });
        this.workers.set(lane, w);
        return w;
    }

    async run(lane, task, payload) {
        const w = this._getOrSpawn(lane);
        if (!w) {
            if (this.fallback) return this.fallback(lane, task, payload);
            throw new Error(`No worker script or fallback configured for lane "${lane}"`);
        }
        const id = this._seq++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            w.postMessage({ id, lane, task, payload });
        });
    }

    terminate(lane) {
        if (lane) {
            const w = this.workers.get(lane);
            w?.terminate?.();
            this.workers.delete(lane);
            return;
        }
        for (const w of this.workers.values()) w?.terminate?.();
        this.workers.clear();
        this.pending.clear();
    }
}
