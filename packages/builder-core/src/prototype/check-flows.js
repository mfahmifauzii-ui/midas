// Flow diagnostics (mirrors Bleed's `pkg/flow/flow.blood` `check_flows`).
// Checks: broken_target, self_loop, unreachable_frame, dead_end_overlay.
import { actionsOf } from './conditional.js';

/**
 * @typedef {{ code: 'broken_target' | 'self_loop' | 'unreachable_frame' | 'dead_end_overlay', page: string, node: string | null, message: string }} FlowIssue
 */

/**
 * Diagnoses flow graph health across all pages in a document.
 * @param {{ pages?: { id: string, name: string, nodes?: any[], prototype?: { flows?: { id: string, name: string, startFrameId: string }[] } }[] }} doc
 * @returns {FlowIssue[]}
 */
export function checkFlows(doc) {
    const pages = doc?.pages || [];
    const nodes = pages.flatMap(p => p.nodes || []);
    const byId = new Map(nodes.map(n => [n.id, n]));
    const pageOf = new Map(pages.flatMap(p => (p.nodes || []).map(n => [n.id, p.name])));
    const topFrameOf = (node) => {
        let cur = node;
        let guard = 0;
        while (cur?.parentId && guard++ < 64) {
            const parent = byId.get(cur.parentId);
            if (!parent || parent.isSection) break;
            cur = parent;
        }
        return cur?.type === 'frame' ? cur : null;
    };

    /** @type {FlowIssue[]} */
    const issues = [];
    const adj = new Map();
    const starts = new Set();
    const overlays = new Set();

    for (const p of pages) {
        for (const f of p.prototype?.flows || []) {
            if (byId.has(f.startFrameId)) starts.add(f.startFrameId);
            else issues.push({ code: 'broken_target', page: p.name, node: null, message: `Flow "${f.name}" starts at missing frame "${f.startFrameId}".` });
        }
    }

    for (const n of nodes) {
        const srcFrame = topFrameOf(n);
        const interactions = n.prototype?.interactions || [];
        for (const inter of interactions) {
            for (const act of (inter.actions || []).flatMap(a => actionsOf(a))) {
                if (!act?.type) continue;
                if (act.type === 'navigate-to' || act.type === 'open-overlay' || act.type === 'scroll-to') {
                    const targetId = act.targetId ?? act.destinationId ?? act.frameId;
                    if (!targetId) continue;
                    if (!byId.has(targetId)) {
                        issues.push({ code: 'broken_target', page: pageOf.get(n.id) || '', node: n.name || n.id, message: `Action "${act.type}" targets missing node "${targetId}".` });
                        continue;
                    }
                    if (act.type === 'open-overlay') overlays.add(targetId);
                    if (srcFrame) {
                        if (act.type === 'navigate-to' && srcFrame.id === targetId) {
                            issues.push({ code: 'self_loop', page: pageOf.get(n.id) || '', node: n.name || n.id, message: `Frame "${srcFrame.name}" navigates to itself.` });
                        }
                        if (!adj.has(srcFrame.id)) adj.set(srcFrame.id, new Set());
                        adj.get(srcFrame.id).add(targetId);
                    }
                }
            }
        }
    }

    // BFS reachability from flow starts.
    if (starts.size > 0) {
        const reached = new Set(starts);
        const q = [...starts];
        while (q.length) {
            const cur = q.shift();
            for (const next of adj.get(cur) || []) {
                if (!reached.has(next)) {
                    reached.add(next);
                    q.push(next);
                }
            }
        }
        for (const p of pages) {
            for (const n of p.nodes || []) {
                const isTop = n.type === 'frame' && (!n.parentId || byId.get(n.parentId)?.isSection);
                if (isTop && !reached.has(n.id) && (adj.has(n.id) || n.prototype?.interactions?.length)) {
                    issues.push({ code: 'unreachable_frame', page: p.name, node: n.name || n.id, message: `Interactive frame "${n.name}" is unreachable from any flow start.` });
                }
            }
        }
    }

    // Dead-end overlay: opened as overlay but neither it nor its descendants has a close-overlay/back action.
    for (const ovId of overlays) {
        const subtree = nodes.filter(x => x.id === ovId || (() => {
            let cur = x, g = 0;
            while (cur?.parentId && g++ < 64) {
                if (cur.parentId === ovId) return true;
                cur = byId.get(cur.parentId);
            }
            return false;
        })());
        const canClose = subtree.some(x => (x.prototype?.interactions || []).some(i => (i.actions || []).flatMap(a => actionsOf(a)).some(a => a?.type === 'close-overlay' || a?.type === 'back')));
        if (!canClose) {
            const ov = byId.get(ovId);
            issues.push({ code: 'dead_end_overlay', page: pageOf.get(ovId) || '', node: ov?.name || ovId, message: `Overlay "${ov?.name || ovId}" has no close or back action.` });
        }
    }

    return issues;
}
