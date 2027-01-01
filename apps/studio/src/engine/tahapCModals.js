// Tahap C modals: Snapshot URL Share (#s=mds1_...), History DAG / Named Snapshots, and Live Lint & A11y Audit.
import { auditDomA11y } from './uiAudit.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SNAPSHOT_PREFIX = '#s=mds1_';
const MAX_SNAPSHOT_BYTES = 128 * 1024;

/** Encodes a small `.midas` document object into a `#s=mds1_...` URL fragment (never sent to server). */
export function encodeSnapshotHash(docData) {
    const json = JSON.stringify(docData);
    const bytes = new TextEncoder().encode(json);
    if (bytes.length > MAX_SNAPSHOT_BYTES) {
        throw new Error(`Snapshot exceeds ${Math.round(MAX_SNAPSHOT_BYTES / 1024)} KB URL limit (${Math.round(bytes.length / 1024)} KB). Use .midas file export.`);
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${SNAPSHOT_PREFIX}${b64}`;
}

/** Decodes a `#s=mds1_...` URL fragment back into a `.midas` document object. */
export function decodeSnapshotHash(hash) {
    if (!hash || !hash.startsWith(SNAPSHOT_PREFIX)) return null;
    const b64 = hash.slice(SNAPSHOT_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
}

/** Runs lightweight live document lint rules (`R048`, `R012`, `R010`) on the active page. */
export function runDocLintChecks(page) {
    const issues = [];
    for (const n of page?.nodes || []) {
        const w = n.w ?? n.width ?? 0;
        const h = n.h ?? n.height ?? 0;
        if (n.type !== 'line' && (w <= 0 || h <= 0)) {
            issues.push({ code: 'R048-zero-size', node: n.name || n.id, message: `Layer "${n.name || n.id}" has zero/negative size.` });
        }
        if (n.type === 'text' && (n.fontSize ?? 14) < 11) {
            issues.push({ code: 'R012-type-min-size', node: n.name || n.id, message: `Text "${n.name || n.id}" is ${n.fontSize}px (< 11px).` });
        }
        if ((n.fills || []).some(f => f?.type === 'image') && !n.altText) {
            issues.push({ code: 'R010-image-alt', node: n.name || n.id, message: `Image layer "${n.name || n.id}" is missing Alt text.` });
        }
    }
    return issues;
}

export function openShareSnapshotModal({ modal, docData, toast }) {
    let url = '';
    let err = '';
    try {
        const hash = encodeSnapshotHash(docData);
        url = `${location.origin}${location.pathname}${hash}`;
    } catch (e) {
        err = e.message;
    }
    modal(`<h3 style="margin:0 0 8px">Share Snapshot Link</h3>`
        + (err
            ? `<div class="small-label" role="alert">${esc(err)}</div>`
            : `<div class="small-label" style="margin-bottom:6px">Embedded in URL fragment (never sent to server):</div><input id="sh-url" class="cmp-input" style="width:100%;margin-bottom:8px" readonly value="${esc(url)}">`)
        + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">`
        + `<button class="cmp-btn" data-close-modal>Close</button>`
        + (!err ? `<button class="cmp-btn primary" id="sh-copy">Copy link</button>` : '')
        + `</div>`);
    document.querySelector('#sh-copy')?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(url);
            toast?.('Snapshot link copied.');
        } catch {
            document.querySelector('#sh-url')?.select?.();
            toast?.('Select and copy the snapshot URL.');
        }
    });
}

export function openHistoryDagModal({ modal, dag, toast }) {
    const render = () => {
        const box = document.querySelector('#hd-list');
        if (!box) return;
        const rows = [...dag.nodes].reverse().slice(0, 30).map(n =>
            `<div class="inspector-section" style="padding:6px 8px;display:flex;justify-content:space-between;align-items:center">`
            + `<span>${n.id === dag.headId ? '● ' : ''}${esc(n.label)}${n.isAgent ? ' <span class="badge">Agent</span>' : ''}</span>`
            + `<small style="opacity:.6">#${n.id}</small></div>`
        ).join('');
        const snaps = dag.snapshots.map(s =>
            `<div class="inspector-section" style="padding:6px 8px;display:flex;justify-content:space-between;align-items:center">`
            + `<span><b>${esc(s.name)}</b></span><button class="cmp-btn" data-hd-restore="${esc(s.id)}">Restore</button></div>`
        ).join('');
        box.innerHTML = `<div class="small-label" style="margin-bottom:4px">Snapshots (${dag.snapshots.length})</div>${snaps || '<div class="empty-state">No snapshots yet.</div>'}<div class="small-label" style="margin:8px 0 4px">History (${dag.nodes.length})</div>${rows}`;
        box.querySelectorAll('[data-hd-restore]').forEach(btn => {
            btn.addEventListener('click', () => {
                dag.restoreSnapshot(btn.getAttribute('data-hd-restore'));
                toast?.('Restored snapshot pointer.');
                render();
            });
        });
    };
    modal(`<h3 style="margin:0 0 8px">History & Snapshots</h3>`
        + `<div style="display:flex;gap:8px;margin-bottom:10px"><input id="hd-snap-name" class="cmp-input" style="flex:1" placeholder="Snapshot name…"><button class="cmp-btn primary" id="hd-save-snap">Save</button><button class="cmp-btn" id="hd-undo-turn">Undo AI turn</button></div>`
        + `<div id="hd-list" style="display:grid;gap:4px;max-height:260px;overflow:auto"></div>`
        + `<div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="cmp-btn" data-close-modal>Close</button></div>`);
    document.querySelector('#hd-save-snap')?.addEventListener('click', () => {
        const name = document.querySelector('#hd-snap-name')?.value?.trim() || `Snapshot ${dag.snapshots.length + 1}`;
        dag.saveSnapshot(name);
        document.querySelector('#hd-snap-name').value = '';
        render();
        toast?.(`Saved snapshot "${name}"`);
    });
    document.querySelector('#hd-undo-turn')?.addEventListener('click', () => {
        const r = dag.undoAgentTurn();
        toast?.(r ? 'Rolled back AI turn.' : 'Head is not an AI agent turn.');
        render();
    });
    render();
}

export function openLintAuditModal({ modal, page, root }) {
    const docIssues = runDocLintChecks(page);
    const a11yIssues = auditDomA11y(root);
    const all = [
        ...docIssues.map(i => ({ badge: i.code, msg: i.message })),
        ...a11yIssues.map(i => ({ badge: `a11y:${i.code}`, msg: i.message })),
    ];
    modal(`<h3 style="margin:0 0 8px">Lint & A11y Audit (${all.length})</h3>`
        + `<div style="display:grid;gap:6px;max-height:280px;overflow:auto">${all.length
            ? all.map(i => `<div class="inspector-section" style="padding:8px"><span class="badge">${esc(i.badge)}</span><div class="small-label" style="margin-top:4px">${esc(i.msg)}</div></div>`).join('')
            : '<div class="empty-state">No lint or accessibility issues found.</div>'}</div>`
        + `<div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="cmp-btn primary" data-close-modal>Close</button></div>`);
}
