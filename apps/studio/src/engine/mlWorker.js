// Lazy WebGPU ML bridge for local `Remove BG` / `Select subject` (U2-Net / BiRefNet ready).
// Falls back cleanly to the local CPU/WASM `remove_background_rgba` path with zero server upload.

export function hasWebGpu(nav = typeof navigator !== 'undefined' ? navigator : null) {
    return !!nav && typeof nav.gpu?.requestAdapter === 'function';
}

export class LocalMlBridge {
    /**
     * @param {{ workerUrl?: string | null, cpuFallback?: Function | null, createWorker?: (url: string) => Worker }} [opts]
     */
    constructor(opts = {}) {
        this.workerUrl = opts.workerUrl || null;
        this.cpuFallback = opts.cpuFallback || null;
        this.createWorker = opts.createWorker || (u => new Worker(u, { type: 'module' }));
        this.worker = null;
        this.backend = 'cpu';
        this._seq = 1;
        this._pending = new Map();
    }

    async init(nav = typeof navigator !== 'undefined' ? navigator : null) {
        if (this.workerUrl && hasWebGpu(nav)) {
            try {
                const adapter = await nav.gpu.requestAdapter();
                if (adapter) {
                    const w = this.createWorker(this.workerUrl);
                    w.addEventListener?.('message', ev => {
                        const { id, result, error } = ev.data || {};
                        const job = this._pending.get(id);
                        if (!job) return;
                        this._pending.delete(id);
                        if (error) job.reject(new Error(error));
                        else job.resolve(result);
                    });
                    this.worker = w;
                    this.backend = 'webgpu';
                    return this.backend;
                }
            } catch { /* fall back to CPU */ }
        }
        this.backend = 'cpu';
        return this.backend;
    }

    async removeBackground(rgba, width, height, opts = {}) {
        const tolerance = opts.tolerance ?? 28;
        const feather = opts.feather ?? 1.5;
        if (this.worker && this.backend === 'webgpu') {
            return {
                backend: 'webgpu',
                rgba: await this._call('remove-bg', { rgba, width, height, tolerance, feather }),
            };
        }
        if (this.cpuFallback) {
            return {
                backend: 'cpu',
                rgba: this.cpuFallback(rgba, width, height, tolerance, feather),
            };
        }
        return { backend: 'cpu', rgba: new Uint8Array(rgba) };
    }

    async selectSubject(rgba, width, height, opts = {}) {
        const res = await this.removeBackground(rgba, width, height, opts);
        const mask = new Uint8Array(width * height);
        for (let i = 0; i < mask.length; i++) mask[i] = res.rgba[i * 4 + 3] ?? 255;
        return { backend: res.backend, mask };
    }

    _call(task, payload) {
        const id = this._seq++;
        return new Promise((resolve, reject) => {
            this._pending.set(id, { resolve, reject });
            this.worker.postMessage({ id, task, payload });
        });
    }

    dispose() {
        this._pending.clear();
        this.worker?.terminate?.();
        this.worker = null;
    }
}
