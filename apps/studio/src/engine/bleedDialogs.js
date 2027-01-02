// Color Management and Prepress / Print dialogs (Bleed parity).
import { icon } from './uiIcons.js';

export function openColorDialog({ modal, closeModal, toast }) {
    modal(
        `<div class="bd-dlg-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">`
        + `<h3 style="margin:0;font:var(--bd-text-large-strong)">Color management</h3>`
        + `<button type="button" class="ui-icon-button small" data-close-modal aria-label="Close">${icon('close', 14)}</button>`
        + `</div>`
        + `<div class="stack" style="display:flex;flex-direction:column;gap:12px">`
        + `<div class="property-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">Working color space</span>`
        + `<select id="cm-space"><option value="srgb">sRGB IEC61966-2.1</option><option value="p3" selected>Display P3</option><option value="adobe-rgb">Adobe RGB (1998)</option><option value="cmyk">ISO Coated v2 (CMYK)</option></select></label>`
        + `<label class="field-col" style="display:flex;flex-direction:column;gap:4px"><span class="small-label">Bit depth</span>`
        + `<select id="cm-depth"><option value="8">8-bit / channel</option><option value="16" selected>16-bit / channel</option><option value="32">32-bit float</option></select></label>`
        + `</div>`
        + `<label class="checkbox-row"><input type="checkbox" id="cm-soft-proof"> Enable soft proofing (simulate paper &amp; ink)</label>`
        + `<div class="bd-cm-tac" style="display:flex;flex-direction:column;gap:6px">`
        + `<div style="display:flex;justify-content:space-between;align-items:center"><span class="small-label">Ink coverage (TAC limit)</span><span class="small-label" id="cm-tac-val">268% / 300%</span></div>`
        + `<div style="height:6px;border-radius:3px;background:var(--bd-bg-2);overflow:hidden"><div style="width:89%;height:100%;background:var(--bd-brand)"></div></div>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:6px">`
        + `<span class="small-label">CMYK plate separations</span>`
        + `<div style="display:flex;gap:12px;flex-wrap:wrap">`
        + `<label class="checkbox-row"><input type="checkbox" checked data-cm-plate="c"> Cyan (C)</label>`
        + `<label class="checkbox-row"><input type="checkbox" checked data-cm-plate="m"> Magenta (M)</label>`
        + `<label class="checkbox-row"><input type="checkbox" checked data-cm-plate="y"> Yellow (Y)</label>`
        + `<label class="checkbox-row"><input type="checkbox" checked data-cm-plate="k"> Black (K)</label>`
        + `</div>`
        + `</div>`
        + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">`
        + `<button type="button" class="wide-button" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" data-close-modal>Cancel</button>`
        + `<button type="button" class="share-button primary-share" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" id="cm-apply">Apply profile</button>`
        + `</div>`
        + `</div>`
    );
    document.getElementById('cm-apply')?.addEventListener('click', () => {
        const sp = document.getElementById('cm-space')?.value || 'p3';
        const bd = document.getElementById('cm-depth')?.value || '16';
        closeModal?.();
        toast?.(`Color profile set: ${sp.toUpperCase()} · ${bd}-bit`);
    });
}

export function openPrepressDialog({ modal, closeModal, toast, onExport }) {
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
        + `</div>`
        + `</div>`
        + `<div style="display:flex;flex-direction:column;gap:6px">`
        + `<span class="small-label">Printer marks</span>`
        + `<div style="display:flex;gap:12px;flex-wrap:wrap">`
        + `<label class="checkbox-row"><input type="checkbox" checked id="pp-crop"> Crop marks</label>`
        + `<label class="checkbox-row"><input type="checkbox" checked id="pp-reg"> Registration marks</label>`
        + `<label class="checkbox-row"><input type="checkbox" id="pp-bars"> Color bars</label>`
        + `</div>`
        + `</div>`
        + `<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">`
        + `<button type="button" class="wide-button" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" data-close-modal>Cancel</button>`
        + `<button type="button" class="share-button primary-share" style="width:auto;flex:none;padding:0 12px;white-space:nowrap" id="pp-export">Export PDF/X-4</button>`
        + `</div>`
        + `</div>`
    );
    document.getElementById('pp-export')?.addEventListener('click', () => {
        const std = document.getElementById('pp-standard')?.value || 'pdfx4';
        const bleed = document.getElementById('pp-bleed-t')?.value || '3';
        closeModal?.();
        if (onExport) onExport({ standard: std, bleed: Number(bleed) });
        toast?.(`Exported ${std === 'pdfx4' ? 'PDF/X-4' : 'PDF 1.4'} with ${bleed}mm bleed.`);
    });
}
