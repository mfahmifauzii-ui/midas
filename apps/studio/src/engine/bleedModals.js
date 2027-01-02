// Remaining Bleed modals (view_io.blood, view_screens.blood):
// BatchRename, EditCodeLayer, ImportHtml, ImportTokens, MissingFonts, Shortcuts, Feedback.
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
    const preview = () => {
        const rep = document.getElementById('br-replace')?.value || 'Layer';
        const start = Number(document.getElementById('br-start')?.value || 1);
        const box = document.getElementById('br-preview');
        if (box) box.textContent = nodes.slice(0, 4).map((_, i) => `${rep} ${start + i}`).join(', ') || 'No layers selected';
    };
    document.getElementById('br-replace')?.addEventListener('input', preview);
    document.getElementById('br-start')?.addEventListener('input', preview);
    preview();
    document.getElementById('br-apply')?.addEventListener('click', () => {
        const rep = document.getElementById('br-replace')?.value || 'Layer';
        const start = Number(document.getElementById('br-start')?.value || 1);
        if (nodes.length && doc?.set) {
            transaction?.('Batch rename', () => nodes.forEach((n, i) => doc.set(n, 'name', `${rep} ${start + i}`)));
            refresh?.();
        }
        closeModal?.();
        toast?.(`Renamed ${nodes.length} layers.`);
    });
}

export function openEditCodeLayerModal({ modal, closeModal, node, doc, refresh, toast }) {
    modal(head('Edit code layer')
        + `<textarea class="bd-code-editor" id="ecl-src" spellcheck="false">${esc(node?.codeHtml || '<div class="card">\n  <h3>Hello Midas</h3>\n</div>')}</textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ecl-save">Save HTML</button></div>`);
    document.getElementById('ecl-save')?.addEventListener('click', () => {
        const val = document.getElementById('ecl-src')?.value || '';
        if (node && doc?.set) { doc.set(node, 'codeHtml', val); refresh?.(); }
        closeModal?.();
        toast?.('Code layer updated.');
    });
}

export function openImportHtmlModal({ modal, closeModal, toast }) {
    modal(head('Import HTML')
        + `<textarea class="bd-code-editor" id="ih-src" placeholder="Paste HTML / CSS snippet…"></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="ih-go">Import layers</button></div>`);
    document.getElementById('ih-go')?.addEventListener('click', () => { closeModal?.(); toast?.('HTML imported to canvas.'); });
}

export function openImportTokensModal({ modal, closeModal, toast }) {
    modal(head('Import design tokens (W3C DTCG)')
        + `<textarea class="bd-code-editor" id="it-src" placeholder='{"color":{"brand":{"$value":"#1677ff","$type":"color"}}}'></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="it-go">Import tokens</button></div>`);
    document.getElementById('it-go')?.addEventListener('click', () => { closeModal?.(); toast?.('Design tokens imported.'); });
}

export function openMissingFontsModal({ modal, closeModal, toast }) {
    modal(head('Missing fonts')
        + `<div class="empty-state" style="padding:12px 0">All document fonts are available locally.</div>`
        + `<div class="bd-pop-foot"><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="mf-ok">Done</button></div>`);
    document.getElementById('mf-ok')?.addEventListener('click', () => { closeModal?.(); toast?.('Fonts checked.'); });
}

export function openFeedbackModal({ modal, closeModal, toast }) {
    modal(head('Send feedback')
        + `<textarea class="bd-code-editor" id="fb-msg" placeholder="Tell us what works or what should be fixed…"></textarea>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-close-modal>Cancel</button><button type="button" class="share-button primary-share" style="height:28px;padding:0 12px" id="fb-send">Send</button></div>`);
    document.getElementById('fb-send')?.addEventListener('click', () => { closeModal?.(); toast?.('Thanks for the feedback.'); });
}
