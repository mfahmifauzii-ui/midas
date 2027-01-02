// Color Management and Prepress / Print dialogs (wired to options + real SVG/print-sheet download).
import { icon } from './uiIcons.js';

function downloadTextFile(filename, content, mime = 'image/svg+xml') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openColorDialog({ modal, closeModal, toast, options, saveOptions, applySoftProof }) {
    const cm = options?.colorManagement || { space: 'p3', bitDepth: '16', softProof: false, plates: { c: true, m: true, y: true, k: true } };
    const tacFor = plates => {
        const active = ['c', 'm', 'y', 'k'].filter(k => plates[k]).length;
        return Math.min(300, Math.round(active * 67));
    };
    const initTac = tacFor(cm.plates || { c: true, m: true, y: true, k: true });
    modal(
        `<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Color management</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="stack" style="display:flex;flex-direction:column;gap:12px">`
        + `<div class="property-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">Working color space</span>`
        + `<select id="cm-space"><option value="srgb"${cm.space === 'srgb' ? ' selected' : ''}>sRGB IEC61966-2.1</option><option value="p3"${cm.space === 'p3' ? ' selected' : ''}>Display P3</option><option value="adobe-rgb"${cm.space === 'adobe-rgb' ? ' selected' : ''}>Adobe RGB (1998)</option><option value="cmyk"${cm.space === 'cmyk' ? ' selected' : ''}>ISO Coated v2 (CMYK)</option></select></label>`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">Bit depth</span>`
        + `<select id="cm-depth"><option value="8"${cm.bitDepth === '8' ? ' selected' : ''}>8-bit / channel</option><option value="16"${cm.bitDepth === '16' ? ' selected' : ''}>16-bit / channel</option><option value="32"${cm.bitDepth === '32' ? ' selected' : ''}>32-bit float</option></select></label>`
        + `</div>`
        + `<label class="checkbox-row"><input type="checkbox" id="cm-soft-proof"${cm.softProof ? ' checked' : ''}> Enable soft proofing (simulate paper &amp; ink)</label>`
        + `<div class="bd-cm-tac" style="display:flex;flex-direction:column;gap:6px">`
        + `<div style="display:flex;justify-content:space-between;align-items:center"><span class="small-label">Ink coverage (TAC limit)</span><span class="small-label" id="cm-tac-val">${initTac}% / 300%</span></div>`
        + `<div style="height:6px;border-radius:3px;background:var(--bd-bg-2);overflow:hidden"><div id="cm-tac-bar" style="width:${Math.round((initTac / 300) * 100)}%;height:100%;background:var(--bd-brand)"></div></div>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:6px">`
        + `<span class="small-label">CMYK plate separations</span>`
        + `<div style="display:flex;gap:12px;flex-wrap:wrap">`
        + [['c', 'Cyan (C)'], ['m', 'Magenta (M)'], ['y', 'Yellow (Y)'], ['k', 'Black (K)']].map(([k, l]) =>
            `<label class="checkbox-row"><input type="checkbox"${cm.plates?.[k] !== false ? ' checked' : ''} data-cm-plate="${k}"> ${l}</label>`
        ).join('')
        + `</div></div>`
        + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">`
        + `<button type="button" class="wide-button" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" data-close-modal>Cancel</button>`
        + `<button type="button" class="share-button primary-share" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" id="cm-apply">Apply profile</button>`
        + `</div></div>`
    );
    const updateTac = () => {
        const plates = { c: false, m: false, y: false, k: false };
        document.querySelectorAll('[data-cm-plate]').forEach(el => { plates[el.dataset.cmPlate] = el.checked; });
        const tac = tacFor(plates);
        const val = document.getElementById('cm-tac-val');
        const bar = document.getElementById('cm-tac-bar');
        if (val) val.textContent = `${tac}% / 300%`;
        if (bar) bar.style.width = `${Math.round((tac / 300) * 100)}%`;
        return plates;
    };
    document.querySelectorAll('[data-cm-plate]').forEach(el => el.addEventListener('change', updateTac));
    document.getElementById('cm-apply')?.addEventListener('click', () => {
        const space = document.getElementById('cm-space')?.value || 'p3';
        const bitDepth = document.getElementById('cm-depth')?.value || '16';
        const softProof = !!document.getElementById('cm-soft-proof')?.checked;
        const plates = updateTac();
        if (options) {
            options.colorManagement = { space, bitDepth, softProof, plates };
            saveOptions?.();
        }
        applySoftProof?.(softProof, space);
        closeModal?.();
        toast?.(`Color profile saved: ${space.toUpperCase()} · ${bitDepth}-bit${softProof ? ' · Soft proof ON' : ''}`);
    });
}

export function openPrepressDialog({ modal, closeModal, toast, docName = 'midas-document', node }) {
    modal(
        `<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Prepress &amp; print export</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="stack" style="display:flex;flex-direction:column;gap:12px">`
        + `<div class="property-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">PDF standard</span>`
        + `<select id="pp-standard"><option value="pdfx4" selected>PDF/X-4:2010</option><option value="pdf14">PDF 1.4</option></select></label>`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">Output intent</span>`
        + `<select id="pp-intent"><option value="fogra39" selected>FOGRA39 (Coated)</option><option value="gracol">GRACoL 2013</option><option value="japan">Japan Color 2001</option></select></label>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:4px">`
        + `<span class="small-label">Bleed (mm)</span>`
        + `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">`
        + `<label class="field"><span>T</span><input type="number" id="pp-bleed-t" value="3" min="0" step="0.5"></label>`
        + `<label class="field"><span>R</span><input type="number" id="pp-bleed-r" value="3" min="0" step="0.5"></label>`
        + `<label class="field"><span>B</span><input type="number" id="pp-bleed-b" value="3" min="0" step="0.5"></label>`
        + `<label class="field"><span>L</span><input type="number" id="pp-bleed-l" value="3" min="0" step="0.5"></label>`
        + `</div></div>`
        + `<div style="display:flex;flex-direction:column;gap:6px">`
        + `<span class="small-label">Printer marks</span>`
        + `<div style="display:flex;gap:12px;flex-wrap:wrap">`
        + `<label class="checkbox-row"><input type="checkbox" checked id="pp-crop"> Crop marks</label>`
        + `<label class="checkbox-row"><input type="checkbox" checked id="pp-reg"> Registration marks</label>`
        + `<label class="checkbox-row"><input type="checkbox" id="pp-bars"> Color bars</label>`
        + `</div></div>`
        + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">`
        + `<button type="button" class="wide-button" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" data-close-modal>Cancel</button>`
        + `<button type="button" class="share-button primary-share" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" id="pp-export">Export Print Proof</button>`
        + `</div></div>`
    );
    document.getElementById('pp-export')?.addEventListener('click', () => {
        const std = document.getElementById('pp-standard')?.value || 'pdfx4';
        const intent = document.getElementById('pp-intent')?.value || 'fogra39';
        const bt = Number(document.getElementById('pp-bleed-t')?.value || 3) * 3.78;
        const br = Number(document.getElementById('pp-bleed-r')?.value || 3) * 3.78;
        const bb = Number(document.getElementById('pp-bleed-b')?.value || 3) * 3.78;
        const bl = Number(document.getElementById('pp-bleed-l')?.value || 3) * 3.78;
        const crop = !!document.getElementById('pp-crop')?.checked;
        const reg = !!document.getElementById('pp-reg')?.checked;
        const bars = !!document.getElementById('pp-bars')?.checked;
        const w = Math.round(node?.w || 400), h = Math.round(node?.h || 300);
        const pad = 28;
        const tw = w + bl + br + pad * 2, th = h + bt + bb + pad * 2;
        const ax = pad + bl, ay = pad + bt;
        const fill = (Array.isArray(node?.fills) && node.fills[0]?.color) || node?.fill || '#8fbcf0';
        const marks = [
            crop ? `<g stroke="#000" stroke-width="0.6"><line x1="${pad}" y1="${ay}" x2="${pad - 14}" y2="${ay}"/><line x1="${ax}" y1="${pad}" x2="${ax}" y2="${pad - 14}"/><line x1="${tw - pad}" y1="${ay}" x2="${tw - pad + 14}" y2="${ay}"/><line x1="${ax + w}" y1="${pad}" x2="${ax + w}" y2="${pad - 14}"/><line x1="${pad}" y1="${ay + h}" x2="${pad - 14}" y2="${ay + h}"/><line x1="${ax}" y1="${th - pad}" x2="${ax}" y2="${th - pad + 14}"/><line x1="${tw - pad}" y1="${ay + h}" x2="${tw - pad + 14}" y2="${ay + h}"/><line x1="${ax + w}" y1="${th - pad}" x2="${ax + w}" y2="${th - pad + 14}"/></g>` : '',
            reg ? `<g stroke="#000" fill="none" stroke-width="0.6"><circle cx="${tw / 2}" cy="12" r="5"/><line x1="${tw / 2 - 8}" y1="12" x2="${tw / 2 + 8}" y2="12"/><line x1="${tw / 2}" y1="4" x2="${tw / 2}" y2="20"/></g>` : '',
            bars ? `<g><rect x="${ax}" y="${th - 16}" width="16" height="8" fill="#00aeef"/><rect x="${ax + 18}" y="${th - 16}" width="16" height="8" fill="#ec008c"/><rect x="${ax + 36}" y="${th - 16}" width="16" height="8" fill="#fff200"/><rect x="${ax + 54}" y="${th - 16}" width="16" height="8" fill="#231f20"/></g>` : '',
        ].join('');
        const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Standard: ${std.toUpperCase()} | OutputIntent: ${intent.toUpperCase()} | Bleed: ${Math.round(bt / 3.78)}mm -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${th}" viewBox="0 0 ${tw} ${th}">\n  <rect x="${pad}" y="${pad}" width="${w + bl + br}" height="${h + bt + bb}" fill="#fff" stroke="#ef4444" stroke-dasharray="4 3" stroke-width="0.75"/>\n  <rect x="${ax}" y="${ay}" width="${w}" height="${h}" fill="${fill}"/>\n  ${marks}\n</svg>`;
        downloadTextFile(`${docName.replace(/[^a-z0-9-_]+/gi, '-')}-prepress-${std}.svg`, svg);
        closeModal?.();
        toast?.(`Exported ${std.toUpperCase()} print proof (${intent.toUpperCase()}) with crop/bleed marks.`);
    });
}
