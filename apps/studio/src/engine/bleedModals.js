// Bleed modals wired to real document state, parsers, font scanner, and local persistence.
import { icon } from './uiIcons.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function head(title) {
    return `<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">${esc(title)}</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`;
}

export function openBatchRenameModal({ modal, closeModal, nodes = [], doc, transaction, refresh, toast }) {
    modal(head(`Batch rename (${nodes.length} layers)`)
        + `<div style="display:flex;flex-direction:column;gap:8px">`
        + `<label class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Match</span><input class="bd-pop-search" id="br-match" placeholder="Current text (optional)" /></label>`
        + `<label class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Replace</span><input class="bd-pop-search" id="br-replace" value="Layer" /></label>`
        + `<label class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Start #</span><input class="bd-pop-search" id="br-start" type="number" value="1" /></label>`
        + `<div class="small-label" id="br-preview" style="padding:6px 8px;border-radius:4px;background:var(--bd-bg-2)"></div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="br-apply">Rename</button></div>`
        + `</div>`);
    const renameFor = (n, i, match, rep, start) => {
        if (match) return String(n.name || '').replaceAll(match, rep);
        return `${rep} ${start + i}`;
    };
    const preview = () => {
        const match = document.getElementById('br-match')?.value || '';
        const rep = document.getElementById('br-replace')?.value || 'Layer';
        const start = Number(document.getElementById('br-start')?.value || 1);
        const box = document.getElementById('br-preview');
        if (box) box.textContent = nodes.slice(0, 4).map((n, i) => renameFor(n, i, match, rep, start)).join(', ') || 'No layers selected';
    };
    document.getElementById('br-match')?.addEventListener('input', preview);
    document.getElementById('br-replace')?.addEventListener('input', preview);
    document.getElementById('br-start')?.addEventListener('input', preview);
    preview();
    document.getElementById('br-apply')?.addEventListener('click', () => {
        const match = document.getElementById('br-match')?.value || '';
        const rep = document.getElementById('br-replace')?.value || 'Layer';
        const start = Number(document.getElementById('br-start')?.value || 1);
        if (nodes.length && doc?.set) {
            transaction?.('Batch rename', () => nodes.forEach((n, i) => doc.set(n, 'name', renameFor(n, i, match, rep, start))));
            refresh?.();
        }
        closeModal?.();
        toast?.(`Renamed ${nodes.length} layers.`);
    });
}

export function openEditCodeLayerModal({ modal, closeModal, node, doc, refresh, toast }) {
    const initial = node?.codeHtml || '<div class="card" style="font-family:Inter,sans-serif;padding:12px">\n  <h3 style="margin:0 0 4px">Hello Midas</h3>\n  <p style="margin:0;color:#52525b">Live sandbox preview</p>\n</div>';
    modal(head('Edit code layer')
        + `<textarea class="bd-code-editor" id="ecl-src" spellcheck="false" style="min-height:110px">${esc(initial)}</textarea>`
        + `<div class="small-label" style="margin:8px 0 4px">Live preview</div>`
        + `<iframe id="ecl-preview" sandbox="" style="width:100%;height:110px;border:1px solid var(--bd-border-1,#e5e5e5);border-radius:6px;background:#fff"></iframe>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ecl-save">Save HTML</button></div>`);
    const srcEl = document.getElementById('ecl-src');
    const prevEl = document.getElementById('ecl-preview');
    const syncPrev = () => { if (prevEl && srcEl) prevEl.srcdoc = srcEl.value; };
    syncPrev();
    srcEl?.addEventListener('input', syncPrev);
    document.getElementById('ecl-save')?.addEventListener('click', () => {
        const val = srcEl?.value || '';
        if (node && doc?.set) { doc.set(node, 'codeHtml', val); refresh?.(); }
        closeModal?.();
        toast?.('Code layer updated.');
    });
}

export function openImportHtmlModal({ modal, closeModal, doc, makeNode, paintOf, transaction, refresh, toast }) {
    modal(head('Import HTML')
        + `<textarea class="bd-code-editor" id="ih-src" placeholder='<div style="background:#1677ff;padding:24px"><h1>Title</h1><p>Body text</p></div>'></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ih-go">Import layers</button></div>`);
    document.getElementById('ih-go')?.addEventListener('click', () => {
        const src = document.getElementById('ih-src')?.value?.trim() || '';
        if (!src || !doc?.page?.nodes) { closeModal?.(); toast?.('Paste HTML snippet first.'); return; }
        const parsed = new DOMParser().parseFromString(src, 'text/html');
        const created = [];
        const uid = p => `${p}-${Math.random().toString(36).slice(2, 9)}`;
        const mk = (type, props) => makeNode ? makeNode(type, props) : {
            id: uid(type), type, name: type, parentId: null,
            x: 0, y: 0, w: 160, h: 100, rotation: 0,
            fills: paintOf ? paintOf(props.fill || '#ffffff') : [{ type: 'solid', color: props.fill || '#ffffff', opacity: 1, visible: true }],
            stroke: '#000000', strokeWidth: 0, radius: 0, opacity: 1, visible: true, locked: false, clip: false, version: 0,
            ...props,
        };
        const toFills = hex => paintOf ? paintOf(hex) : [{ type: 'solid', color: hex, opacity: 1, visible: true }];
        transaction?.('Import HTML', () => {
            const rootNode = mk('frame', {
                name: 'Imported HTML', parentId: null,
                x: 80, y: 80, w: 360, h: 220, fills: toFills('#ffffff'), radius: 8,
                layout: 'vertical', gap: 12, padT: 20, padR: 20, padB: 20, padL: 20,
            });
            doc.page.nodes.push(rootNode);
            created.push(rootNode);
            let yOff = 20;
            parsed.body.querySelectorAll('h1,h2,h3,h4,p,button,a,span,li').forEach((el, idx) => {
                if (idx > 20) return;
                const txt = el.textContent?.trim();
                if (!txt) return;
                const tag = el.tagName.toLowerCase();
                const isHeading = tag === 'h1' || tag === 'h2' || tag === 'h3';
                const child = mk('text', {
                    name: txt.slice(0, 24), parentId: rootNode.id,
                    x: 20, y: yOff, w: 320, h: isHeading ? 30 : 22,
                    text: txt, fontFamily: 'Inter', fontSize: tag === 'h1' ? 24 : tag === 'h2' ? 18 : 14,
                    fontWeight: isHeading ? 600 : 400, fills: toFills(tag === 'button' ? '#1677ff' : '#18181b'),
                    lineHeight: 1.35,
                });
                doc.page.nodes.push(child);
                created.push(child);
                yOff += (isHeading ? 36 : 26);
            });
            rootNode.h = Math.max(120, yOff + 20);
        });
        refresh?.();
        closeModal?.();
        toast?.(`Imported ${created.length} layer(s) from HTML.`);
    });
}

export function openImportTokensModal({ modal, closeModal, onImportJson, toast }) {
    modal(head('Import design tokens (W3C DTCG)')
        + `<textarea class="bd-code-editor" id="it-src" placeholder='{"Brand":{"modes":{"Light":{"color/primary":{"type":"color","value":"#1677ff"}}}}}'></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="it-go">Import tokens</button></div>`);
    document.getElementById('it-go')?.addEventListener('click', () => {
        const raw = document.getElementById('it-src')?.value?.trim() || '';
        if (!raw) { toast?.('Paste token JSON first.'); return; }
        try {
            const stats = onImportJson?.(raw);
            closeModal?.();
            if (stats) toast?.(`Imported ${stats.variables ?? 0} variable(s) across ${stats.collections ?? 0} collection(s).`);
            else toast?.('Design tokens imported.');
        } catch (err) {
            toast?.(`Token import error: ${err?.message || err}`);
        }
    });
}

export function openMissingFontsModal({ modal, closeModal, doc, transaction, refresh, toast }) {
    const used = new Set();
    for (const p of doc?.data?.pages || []) {
        for (const n of p.nodes || []) {
            if (n.type === 'text' && n.fontFamily) used.add(n.fontFamily);
        }
    }
    const loaded = new Set([...(document.fonts || [])].filter(f => f.status === 'loaded').map(f => f.family.replace(/['"]/g, '').toLowerCase()));
    const builtIn = new Set(['inter', 'jetbrains mono', 'sans-serif', 'serif', 'monospace', 'system-ui', 'arial', 'helvetica']);
    const missing = [...used].filter(f => !builtIn.has(f.toLowerCase()) && !loaded.has(f.toLowerCase()));

    const body = missing.length
        ? `<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px">`
          + missing.map(f => `<div class="bd-ph-cpill" style="justify-content:space-between"><span>${esc(f)}</span><span class="small-label">Missing</span></div>`).join('')
          + `</div>`
        : `<div class="empty-state" style="padding:12px 0">All ${used.size} document font(s) are available locally.</div>`;
    modal(head(`Missing fonts (${missing.length})`)
        + body
        + `<div class="bd-pop-foot">`
        + (missing.length ? `<button type="button" class="bd-btn-soft" id="mf-replace">Replace with Inter</button>` : '')
        + `<button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="mf-ok">Done</button></div>`);
    document.getElementById('mf-replace')?.addEventListener('click', () => {
        const missSet = new Set(missing);
        transaction?.('Replace missing fonts', () => {
            for (const p of doc?.data?.pages || []) {
                for (const n of p.nodes || []) {
                    if (n.type === 'text' && missSet.has(n.fontFamily)) doc.set(n, 'fontFamily', 'Inter');
                }
            }
        });
        refresh?.();
        closeModal?.();
        toast?.(`Replaced ${missing.length} missing font(s) with Inter.`);
    });
    document.getElementById('mf-ok')?.addEventListener('click', () => closeModal?.());
}

export function openFeedbackModal({ modal, closeModal, toast }) {
    modal(head('Send feedback')
        + `<textarea class="bd-code-editor" id="fb-msg" placeholder="Tell us what works or what should be fixed…"></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="fb-send">Save feedback</button></div>`);
    document.getElementById('fb-send')?.addEventListener('click', () => {
        const msg = document.getElementById('fb-msg')?.value?.trim() || '';
        if (!msg) { toast?.('Write a message first.'); return; }
        try {
            const list = JSON.parse(localStorage.getItem('midas.feedback.v1') || '[]');
            list.push({ message: msg, at: new Date().toISOString() });
            localStorage.setItem('midas.feedback.v1', JSON.stringify(list));
        } catch { }
        closeModal?.();
        toast?.('Feedback saved locally.');
    });
}
