// Browser tab memory/limits evaluator & UI pill helper (mirrors `crates/midas-core/src/limits.rs`).

const BYTES_PER_NODE = 1800;
const SAVE_RESERVE = 32 * 1024 * 1024;
const DEFAULT_BUDGET = 512 * 1024 * 1024;

/**
 * Evaluates current document footprint and returns escalation state + message.
 * @param {number} nodeCount
 * @param {number} [rasterBytes]
 * @param {number} [budgetBytes]
 */
export function evaluateBrowserLimits(nodeCount, rasterBytes = 0, budgetBytes = DEFAULT_BUDGET) {
    const estimatedBytes = Math.max(0, nodeCount) * BYTES_PER_NODE + Math.max(0, rasterBytes);
    const effectiveBudget = Math.max(1, budgetBytes - SAVE_RESERVE);
    const usageRatio = estimatedBytes / effectiveBudget;
    let escalation = 'ok';
    let message = null;
    if (usageRatio >= 0.9) {
        escalation = 'safety-line';
        message = 'Memory critical — save .midas now to avoid tab crash.';
    } else if (usageRatio >= 0.72) {
        escalation = 'limit-banner';
        message = 'High memory usage — consider saving .midas or reducing raster sizes.';
    } else if (usageRatio >= 0.45) {
        escalation = 'memory-pill';
        message = 'Moderate memory usage.';
    }
    return { escalation, estimatedBytes, budgetBytes: effectiveBudget, usageRatio, message };
}

/** Renders a compact HTML Memory Pill badge (reuses shared `.badge` primitive). */
export function renderMemoryPillHtml(report) {
    const mb = Math.max(1, Math.round((report?.estimatedBytes || 0) / (1024 * 1024)));
    const cls = report?.escalation === 'safety-line' ? 'danger' : report?.escalation === 'limit-banner' ? 'warn' : '';
    return `<span class="badge memory-pill ${cls}" data-memory-pill title="${report?.message || 'Memory usage healthy'}">${mb} MB</span>`;
}
