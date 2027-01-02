// Bleed-exact docked popovers (view_overlays.blood), positioned 8px left of the right panel.
// Includes: BlendIf (280px), BrushTips (240px), CornerSmooth (240px), LutPicker (240px),
// VectorWarp (240px), FontPicker (240px), and Share popover (280px).
import { icon } from './uiIcons.js';
import { bdSliderRow } from './photoShaderPanel.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function closeAllPopovers() {
    document.querySelectorAll('.bd-popover').forEach(el => el.remove());
}

function mountPopover({ id, title, width = 240, bodyHtml, onClose, anchorEl }) {
    closeAllPopovers();
    const pop = document.createElement('div');
    pop.id = id;
    pop.className = 'bd-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', title);
    pop.style.width = `${width}px`;

    const rp = document.querySelector('#right-panel')?.getBoundingClientRect();
    const rightGap = rp ? Math.max(8, window.innerWidth - rp.left + 8) : 248;
    const anchorTop = anchorEl?.getBoundingClientRect?.().top ?? 88;
    const top = Math.max(56, Math.min(window.innerHeight - 360, Math.round(anchorTop)));
    pop.style.right = `${Math.round(rightGap)}px`;
    pop.style.top = `${top}px`;

    pop.innerHTML = `<div class="bd-pop-head"><span>${esc(title)}</span>`
        + `<button type="button" class="ui-icon-button small" data-bd-pop-close aria-label="Close">${icon('close', 14)}</button>`
        + `</div><div class="bd-pop-body">${bodyHtml}</div>`;

    document.body.appendChild(pop);
    const pr = pop.getBoundingClientRect();
    const clampedTop = Math.max(56, Math.min(window.innerHeight - pr.height - 16, top));
    pop.style.top = `${Math.round(clampedTop)}px`;
    const close = () => { pop.remove(); onClose?.(); };
    pop.querySelector('[data-bd-pop-close]')?.addEventListener('click', close);

    // Live-update any .bd-slider inside the popover
    pop.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
        inp.addEventListener('input', () => {
            const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
            inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
            const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
            if (out) {
                const sfx = inp.getAttribute('data-dev-suffix') || '';
                out.textContent = sfx ? `${Math.round(v)}${sfx}` : String(Math.round(v));
            }
        });
    });

    const onEsc = e => { if (e.key === 'Escape') { close(); window.removeEventListener('keydown', onEsc); } };
    window.addEventListener('keydown', onEsc);
    return { pop, close };
}

/** 1. Blend If popover (280px) — channel Gray/R/G/B, dual split gradient ranges, Reset. */
export function openBlendIfPopover({ anchorEl, node, doc, toast }) {
    const ch = node?.blendIf?.channel || 'gray';
    const bodyHtml = `<div class="bd-dev-seg bd-dev-seg-4" role="tablist" aria-label="Blend If channel">`
        + [['gray', 'Gray'], ['r', 'R'], ['g', 'G'], ['b', 'B']].map(([k, l]) =>
            `<button type="button" class="${k === ch ? 'active' : ''}" data-bi-ch="${k}" role="tab">${l}</button>`
        ).join('') + `</div>`
        + `<div class="bd-bi-group"><span class="small-label">This layer</span><div class="bd-bi-bar"></div>`
        + bdSliderRow({ id: 'bi_this_lo', label: 'Shadow', min: 0, max: 255, step: 1, val: node?.blendIf?.thisLo ?? 0, bipolar: false })
        + bdSliderRow({ id: 'bi_this_hi', label: 'Highlight', min: 0, max: 255, step: 1, val: node?.blendIf?.thisHi ?? 255, bipolar: false })
        + `</div>`
        + `<div class="bd-bi-group"><span class="small-label">Underlying layer</span><div class="bd-bi-bar"></div>`
        + bdSliderRow({ id: 'bi_under_lo', label: 'Shadow', min: 0, max: 255, step: 1, val: node?.blendIf?.underLo ?? 0, bipolar: false })
        + bdSliderRow({ id: 'bi_under_hi', label: 'Highlight', min: 0, max: 255, step: 1, val: node?.blendIf?.underHi ?? 255, bipolar: false })
        + `</div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-bi-reset>Reset</button></div>`;
    const { pop } = mountPopover({ id: 'pop-blend-if', title: 'Blend If', width: 280, bodyHtml, anchorEl });
    pop.querySelectorAll('[data-bi-ch]').forEach(btn => {
        btn.addEventListener('click', () => {
            pop.querySelectorAll('[data-bi-ch]').forEach(b => b.classList.toggle('active', b === btn));
            if (node && doc?.set) doc.set(node, 'blendIf', { ...(node.blendIf || {}), channel: btn.dataset.biCh });
        });
    });
    pop.querySelector('[data-bi-reset]')?.addEventListener('click', () => {
        if (node && doc?.set) doc.set(node, 'blendIf', { channel: 'gray', thisLo: 0, thisHi: 255, underLo: 0, underHi: 255 });
        pop.querySelectorAll('input[data-dev-kernel]').forEach(inp => {
            inp.value = inp.dataset.devKernel.endsWith('_hi') ? '255' : '0';
            inp.dispatchEvent(new Event('input', { bubbles: true }));
        });
        toast?.('Blend If reset.');
    });
    return pop;
}

/** 2. Brush Tips popover (240px) — tip gallery + Size/Hardness/Spacing/Angle/Roundness sliders. */
export function openBrushTipsPopover({ anchorEl, values = {}, onChange, toast }) {
    const tips = [
        ['round-hard', 'Round Hard'], ['round-soft', 'Round Soft'], ['flat', 'Flat'],
        ['chisel', 'Chisel'], ['airbrush', 'Airbrush'], ['chalk', 'Chalk'], ['ink', 'Ink'], ['scatter', 'Scatter'],
    ];
    const bodyHtml = `<div class="bd-tips-grid">${tips.map(([id, label], i) =>
        `<button type="button" class="bd-tip-card${i === 0 ? ' active' : ''}" data-tip-pick="${id}" title="${esc(label)}"><span class="bd-tip-dot bd-tip-${id}"></span><span>${esc(label)}</span></button>`
    ).join('')}</div>`
        + bdSliderRow({ id: 'tip_size', label: 'Size', min: 1, max: 200, step: 1, val: values.size ?? 30, bipolar: false, suffix: 'px' })
        + bdSliderRow({ id: 'tip_hard', label: 'Hardness', min: 0, max: 100, step: 1, val: values.hardness ?? 100, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'tip_space', label: 'Spacing', min: 1, max: 200, step: 1, val: 12, bipolar: false, suffix: '%' })
        + bdSliderRow({ id: 'tip_angle', label: 'Angle', min: 0, max: 360, step: 1, val: 0, bipolar: false, suffix: '°' })
        + bdSliderRow({ id: 'tip_round', label: 'Roundness', min: 10, max: 100, step: 1, val: 100, bipolar: false, suffix: '%' });
    const { pop } = mountPopover({ id: 'pop-brush-tips', title: 'Brush tips', width: 240, bodyHtml, anchorEl });
    pop.querySelectorAll('[data-tip-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
            pop.querySelectorAll('[data-tip-pick]').forEach(b => b.classList.toggle('active', b === btn));
            toast?.(`Brush tip: ${btn.title}`);
        });
    });
    pop.querySelector('input[data-dev-kernel="tip_size"]')?.addEventListener('input', e => onChange?.({ size: Number(e.target.value) }));
    pop.querySelector('input[data-dev-kernel="tip_hard"]')?.addEventListener('input', e => onChange?.({ hardness: Number(e.target.value) }));
    return pop;
}

/** 3. Corner Smoothing popover (240px) — iOS squircle smoothing 0–100%. */
export function openCornerSmoothPopover({ anchorEl, node, doc, refresh }) {
    const val = Number(node?.cornerSmoothing ?? 0);
    const bodyHtml = `<div class="bd-pop-note small-label">Smooth corners like iOS squircles.</div>`
        + bdSliderRow({ id: 'corner_smooth', label: 'Smoothing', min: 0, max: 100, step: 1, val, bipolar: false, suffix: '%' })
        + `<div class="bd-pop-chips">`
        + [['0', '0%'], ['60', 'iOS 60%'], ['100', '100%']].map(([v, l]) => `<button type="button" class="bd-btn-soft" data-cs-preset="${v}">${l}</button>`).join('')
        + `</div>`;
    const { pop } = mountPopover({ id: 'pop-corner-smooth', title: 'Corner smoothing', width: 240, bodyHtml, anchorEl });
    const apply = v => {
        if (node && doc?.set) { doc.set(node, 'cornerSmoothing', v); refresh?.(); }
    };
    pop.querySelector('input[data-dev-kernel="corner_smooth"]')?.addEventListener('input', e => apply(Number(e.target.value)));
    pop.querySelectorAll('[data-cs-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            const v = Number(btn.dataset.csPreset);
            const inp = pop.querySelector('input[data-dev-kernel="corner_smooth"]');
            if (inp) { inp.value = String(v); inp.dispatchEvent(new Event('input', { bubbles: true })); }
            apply(v);
        });
    });
    return pop;
}

/** 4. LUT / Looks Picker popover (240px) — visual LUT grid + Import .cube button. */
export function openLutPickerPopover({ anchorEl, node, doc, toast, refresh }) {
    const looks = [
        ['none', 'Original', 'linear-gradient(135deg,#e5e5e5,#999)'],
        ['fuji400h', 'Fuji 400H', 'linear-gradient(135deg,#a8d8c8,#e8b4a0)'],
        ['portra', 'Portra 400', 'linear-gradient(135deg,#f3d5b5,#c98a5b)'],
        ['trix', 'Tri-X B&W', 'linear-gradient(135deg,#222,#bbb)'],
        ['velvia', 'Velvia 50', 'linear-gradient(135deg,#3b82f6,#ec4899)'],
        ['cine-teal', 'Teal Orange', 'linear-gradient(135deg,#0f766e,#ea580c)'],
    ];
    const active = node?.photoLut?.id || 'none';
    const bodyHtml = `<div class="bd-lut-grid">${looks.map(([id, label, bg]) =>
        `<button type="button" class="bd-lut-card${id === active ? ' active' : ''}" data-lut-id="${id}"><span class="bd-lut-swatch" style="background:${bg}"></span><span>${esc(label)}</span></button>`
    ).join('')}</div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" style="width:100%" data-lut-import>Import .cube LUT…</button></div>`;
    const { pop } = mountPopover({ id: 'pop-lut-picker', title: 'Looks', width: 240, bodyHtml, anchorEl });
    pop.querySelectorAll('[data-lut-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            pop.querySelectorAll('[data-lut-id]').forEach(b => b.classList.toggle('active', b === btn));
            if (node && doc?.set) doc.set(node, 'photoLut', btn.dataset.lutId === 'none' ? null : { id: btn.dataset.lutId });
            toast?.(`Look applied: ${btn.textContent.trim()}`);
            refresh?.();
        });
    });
    pop.querySelector('[data-lut-import]')?.addEventListener('click', () => toast?.('Choose a .cube LUT file in Adjustments.'));
    return pop;
}

/** 5. Vector Warp & Distort popover (240px) — Warp|Distort tabs, Style select, sliders, Reset/Apply. */
export function openVectorWarpPopover({ anchorEl, node, doc, toast, refresh }) {
    const bodyHtml = `<div class="bd-dev-seg" role="tablist"><button type="button" class="active" data-vw-tab="warp">Warp</button><button type="button" data-vw-tab="distort">Distort</button></div>`
        + `<div class="bd-dev-select-row"><span class="bd-dev-lbl">Style</span><select class="bd-dev-select" id="vw-style">`
        + ['Arc', 'Arch', 'Bulge', 'Flag', 'Wave', 'Fish', 'Twist', 'Pucker', 'Roughen'].map(s => `<option value="${s.toLowerCase()}">${s}</option>`).join('')
        + `</select></div>`
        + `<div class="bd-dev-seg" style="margin:6px 0"><button type="button" class="active" data-vw-dir="h">Horizontal</button><button type="button" data-vw-dir="v">Vertical</button></div>`
        + bdSliderRow({ id: 'warp_bend', label: 'Bend', min: -100, max: 100, step: 1, val: 25, suffix: '%' })
        + bdSliderRow({ id: 'warp_h', label: 'Horiz.', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + bdSliderRow({ id: 'warp_v', label: 'Vert.', min: -100, max: 100, step: 1, val: 0, suffix: '%' })
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" data-vw-reset>Reset</button><button type="button" class="share-button primary-share" style="height:24px" data-vw-apply>Apply</button></div>`;
    const { pop, close } = mountPopover({ id: 'pop-vector-warp', title: 'Warp & distort', width: 240, bodyHtml, anchorEl });
    pop.querySelectorAll('[data-vw-tab]').forEach(btn => btn.addEventListener('click', () => {
        pop.querySelectorAll('[data-vw-tab]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    pop.querySelectorAll('[data-vw-dir]').forEach(btn => btn.addEventListener('click', () => {
        pop.querySelectorAll('[data-vw-dir]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    pop.querySelector('[data-vw-reset]')?.addEventListener('click', () => {
        pop.querySelectorAll('input[data-dev-kernel]').forEach(inp => { inp.value = '0'; inp.dispatchEvent(new Event('input', { bubbles: true })); });
    });
    pop.querySelector('[data-vw-apply]')?.addEventListener('click', () => {
        const style = pop.querySelector('#vw-style')?.value || 'arc';
        const bend = Number(pop.querySelector('input[data-dev-kernel="warp_bend"]')?.value || 0);
        if (node && doc?.set) { doc.set(node, 'warp', { style, bend }); refresh?.(); }
        toast?.(`Applied ${style} warp (${bend}%).`);
        close();
    });
    return pop;
}

/** 6. Font Picker popover (240px) — quick font search + family list + Open Font Studio. */
export function openFontPickerPopover({ anchorEl, currentFamily = 'Inter', onSelect, onOpenStudio }) {
    const fonts = ['Inter', 'Roboto', 'Open Sans', 'DM Sans', 'Plus Jakarta Sans', 'Space Grotesk', 'Playfair Display', 'Merriweather', 'JetBrains Mono', 'Fira Code'];
    const bodyHtml = `<input class="bd-pop-search" id="fp-search" placeholder="Search fonts…" autocomplete="off" spellcheck="false" />`
        + `<div class="bd-fp-list">${fonts.map(f =>
            `<button type="button" class="bd-fp-item${f === currentFamily ? ' active' : ''}" data-fp-pick="${esc(f)}" style="font-family:'${esc(f)}',sans-serif">${esc(f)}</button>`
        ).join('')}</div>`
        + `<div class="bd-pop-foot"><button type="button" class="bd-btn-soft" style="width:100%" data-fp-studio>Open Font Studio…</button></div>`;
    const { pop, close } = mountPopover({ id: 'pop-font-picker', title: 'Fonts', width: 240, bodyHtml, anchorEl });
    pop.querySelector('#fp-search')?.addEventListener('input', e => {
        const q = e.target.value.trim().toLowerCase();
        pop.querySelectorAll('[data-fp-pick]').forEach(btn => {
            btn.style.display = !q || btn.dataset.fpPick.toLowerCase().includes(q) ? '' : 'none';
        });
    });
    pop.querySelectorAll('[data-fp-pick]').forEach(btn => {
        btn.addEventListener('click', () => { onSelect?.(btn.dataset.fpPick); close(); });
    });
    pop.querySelector('[data-fp-studio]')?.addEventListener('click', () => { close(); onOpenStudio?.(); });
    return pop;
}

/** 7. Share popover (280px) — copy link, snapshot link, portable .midas, quick export. */
export function openSharePopover({ anchorEl, onSavePortable, onShareSnapshot, onOpenExport, toast }) {
    const bodyHtml = `<div class="bd-pop-stack">`
        + `<button type="button" class="bd-share-row" data-sh-copy>${icon('link', 14)}<span>Copy link to document</span></button>`
        + `<button type="button" class="bd-share-row" data-sh-snap>${icon('sparkles', 14)}<span>Create offline snapshot (#s=mds1_)</span></button>`
        + `<button type="button" class="bd-share-row" data-sh-midas>${icon('download', 14)}<span>Save portable .midas copy</span></button>`
        + `<button type="button" class="bd-share-row" data-sh-export>${icon('upload', 14)}<span>Export assets…</span></button>`
        + `</div>`;
    const { pop, close } = mountPopover({ id: 'pop-share', title: 'Share', width: 280, bodyHtml, anchorEl });
    pop.querySelector('[data-sh-copy]')?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(window.location.href); toast?.('Link copied to clipboard.'); }
        catch { toast?.('Link ready to copy.'); }
        close();
    });
    pop.querySelector('[data-sh-snap]')?.addEventListener('click', () => { close(); onShareSnapshot?.(); });
    pop.querySelector('[data-sh-midas]')?.addEventListener('click', () => { close(); onSavePortable?.(); });
    pop.querySelector('[data-sh-export]')?.addEventListener('click', () => { close(); onOpenExport?.(); });
    return pop;
}

/** 8. 3D popover (240px) — exact Bleed view_overlays.blood:vo_vector_3d (Shape | Material | Light). */
export function open3DPopover({ anchorEl, node, doc, toast, refresh }) {
    const t3 = {
        enabled: true,
        mode: 'extrude',
        depth: 48,
        bevel: 'none',
        bevelSize: 4,
        bevelHeight: 4,
        axis: 'left',
        angle: 360,
        offset: 0,
        steps: 24,
        cap: true,
        view: '3/4',
        rotateX: -22,
        rotateY: 28,
        rotateZ: 0,
        perspective: 25,
        roughness: 50,
        metallic: 10,
        shininess: 40,
        shading: 'plastic',
        lightAzimuth: 45,
        lightElevation: 55,
        lightIntensity: 80,
        lightAmbient: 30,
        lightSoftness: 40,
        ...(node?.transform3d || {}),
    };
    let activeTab = 'shape';

    const save = patch => {
        Object.assign(t3, patch);
        if (node && doc?.set) {
            doc.set(node, 'transform3d', { ...t3 });
            refresh?.();
        }
    };

    const renderBody = () => {
        const tabs = `<div class="bd-3d-tabs" role="tablist">`
            + [['shape', 'Shape'], ['material', 'Material'], ['light', 'Light']].map(([k, l]) =>
                `<button type="button" class="${k === activeTab ? 'active' : ''}" data-3d-tab="${k}" role="tab">${l}</button>`
            ).join('') + `</div>`;

        let inner = '';
        if (activeTab === 'shape') {
            const modeSeg = `<div class="bd-dev-seg" role="tablist">`
                + `<button type="button" class="${t3.mode !== 'revolve' ? 'active' : ''}" data-3d-mode="extrude">Extrude</button>`
                + `<button type="button" class="${t3.mode === 'revolve' ? 'active' : ''}" data-3d-mode="revolve">Revolve</button>`
                + `</div>`;
            const modeControls = t3.mode === 'revolve'
                ? `<div class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Axis</span><div class="bd-dev-seg bd-dev-seg-3" style="margin:0">`
                  + ['left', 'center', 'right'].map(a => `<button type="button" class="${t3.axis === a ? 'active' : ''}" data-3d-axis="${a}">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')
                  + `</div></div>`
                  + bdSliderRow({ id: 'd3_angle', label: 'Angle', min: 0, max: 360, step: 1, val: t3.angle, bipolar: false, suffix: '°' })
                  + bdSliderRow({ id: 'd3_offset', label: 'Offset', min: -100, max: 100, step: 1, val: t3.offset })
                  + bdSliderRow({ id: 'd3_steps', label: 'Steps', min: 4, max: 64, step: 1, val: t3.steps, bipolar: false })
                : bdSliderRow({ id: 'd3_depth', label: 'Depth', min: 0, max: 200, step: 1, val: t3.depth, bipolar: false })
                  + `<div class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Bevel</span><select class="bd-dev-select" data-3d-bevel aria-label="Bevel">`
                  + [['none', 'None'], ['round', 'Round'], ['chamfer', 'Chamfer'], ['classic', 'Classic']].map(([v, l]) => `<option value="${v}"${t3.bevel === v ? ' selected' : ''}>${l}</option>`).join('')
                  + `</select></div>`
                  + (t3.bevel !== 'none'
                      ? bdSliderRow({ id: 'd3_bsize', label: 'Size', min: 1, max: 32, step: 1, val: t3.bevelSize, bipolar: false })
                        + bdSliderRow({ id: 'd3_bheight', label: 'Height', min: 1, max: 32, step: 1, val: t3.bevelHeight, bipolar: false })
                      : '');
            const views = `<div class="bd-dev-seg bd-dev-seg-4" style="margin:6px 0 2px">`
                + [['3/4', -22, 28, 0], ['Front', 0, 0, 0], ['Iso', -35, 45, 0], ['Top', -90, 0, 0]].map(([l, rx, ry, rz]) =>
                    `<button type="button" class="${t3.view === l ? 'active' : ''}" data-3d-view="${l}" data-rx="${rx}" data-ry="${ry}" data-rz="${rz}">${l}</button>`
                ).join('') + `</div>`;
            inner = modeSeg + modeControls
                + `<label class="checkbox-row" style="margin:4px 0"><input type="checkbox" data-3d-cap${t3.cap ? ' checked' : ''}> Close the ends</label>`
                + `<div class="bd-pop-div"></div>`
                + views
                + bdSliderRow({ id: 'd3_rx', label: 'Rotate X', min: -180, max: 180, step: 1, val: t3.rotateX, suffix: '°' })
                + bdSliderRow({ id: 'd3_ry', label: 'Rotate Y', min: -180, max: 180, step: 1, val: t3.rotateY, suffix: '°' })
                + bdSliderRow({ id: 'd3_rz', label: 'Rotate Z', min: -180, max: 180, step: 1, val: t3.rotateZ, suffix: '°' })
                + bdSliderRow({ id: 'd3_persp', label: 'Perspective', min: 0, max: 100, step: 1, val: t3.perspective, bipolar: false, suffix: '%' });
        } else if (activeTab === 'material') {
            inner = bdSliderRow({ id: 'd3_rough', label: 'Roughness', min: 0, max: 100, step: 1, val: t3.roughness, bipolar: false, suffix: '%' })
                + bdSliderRow({ id: 'd3_metal', label: 'Metallic', min: 0, max: 100, step: 1, val: t3.metallic, bipolar: false, suffix: '%' })
                + bdSliderRow({ id: 'd3_shine', label: 'Shininess', min: 0, max: 100, step: 1, val: t3.shininess, bipolar: false, suffix: '%' })
                + `<div class="bd-dev-select-row" style="padding:0"><span class="bd-dev-lbl">Shading</span><select class="bd-dev-select" data-3d-shading aria-label="Shading">`
                + [['plastic', 'Plastic'], ['matte', 'Matte'], ['metal', 'Metal'], ['wireframe', 'Wireframe']].map(([v, l]) => `<option value="${v}"${t3.shading === v ? ' selected' : ''}>${l}</option>`).join('')
                + `</select></div>`;
        } else {
            inner = bdSliderRow({ id: 'd3_laz', label: 'Azimuth', min: 0, max: 360, step: 1, val: t3.lightAzimuth, bipolar: false, suffix: '°' })
                + bdSliderRow({ id: 'd3_lel', label: 'Elevation', min: 0, max: 90, step: 1, val: t3.lightElevation, bipolar: false, suffix: '°' })
                + bdSliderRow({ id: 'd3_lint', label: 'Intensity', min: 0, max: 100, step: 1, val: t3.lightIntensity, bipolar: false, suffix: '%' })
                + bdSliderRow({ id: 'd3_lamb', label: 'Ambient', min: 0, max: 100, step: 1, val: t3.lightAmbient, bipolar: false, suffix: '%' })
                + bdSliderRow({ id: 'd3_lsoft', label: 'Softness', min: 0, max: 100, step: 1, val: t3.lightSoftness, bipolar: false, suffix: '%' });
        }

        const foot = `<div class="bd-3d-foot">`
            + `<button type="button" class="bd-dev-auto" data-3d-expand>Expand to vectors</button>`
            + `<button type="button" class="bd-dev-auto" data-3d-remove>Remove</button>`
            + `</div>`;
        return tabs + `<div class="bd-3d-inner">${inner}</div>` + foot;
    };

    const { pop, close } = mountPopover({ id: 'pop-3d', title: '3D', width: 240, bodyHtml: renderBody(), anchorEl });
    pop.classList.add('bd-pop-3d');

    const bind = () => {
        const body = pop.querySelector('.bd-pop-body');
        if (!body) return;
        body.querySelectorAll('.bd-slider > input[type="range"]').forEach(inp => {
            inp.addEventListener('input', () => {
                const min = Number(inp.min || 0), max = Number(inp.max || 1), v = Number(inp.value || 0);
                inp.parentElement?.style?.setProperty('--p', (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0).toFixed(3));
                const out = inp.closest('.bd-dev-row')?.querySelector('.bd-dev-val');
                if (out) {
                    const sfx = inp.getAttribute('data-dev-suffix') || '';
                    out.textContent = sfx ? `${Math.round(v)}${sfx}` : String(Math.round(v));
                }
                const map = { d3_depth: 'depth', d3_bsize: 'bevelSize', d3_bheight: 'bevelHeight', d3_angle: 'angle', d3_offset: 'offset', d3_steps: 'steps', d3_rx: 'rotateX', d3_ry: 'rotateY', d3_rz: 'rotateZ', d3_persp: 'perspective', d3_rough: 'roughness', d3_metal: 'metallic', d3_shine: 'shininess', d3_laz: 'lightAzimuth', d3_lel: 'lightElevation', d3_lint: 'lightIntensity', d3_lamb: 'lightAmbient', d3_lsoft: 'lightSoftness' };
                const k = map[inp.dataset.devKernel];
                if (k) save({ [k]: v });
            });
        });
        body.querySelectorAll('[data-3d-tab]').forEach(b => b.addEventListener('click', () => {
            activeTab = b.dataset['3dTab'];
            body.innerHTML = renderBody();
            bind();
        }));
        body.querySelectorAll('[data-3d-mode]').forEach(b => b.addEventListener('click', () => {
            save({ mode: b.dataset['3dMode'] });
            body.innerHTML = renderBody();
            bind();
        }));
        body.querySelectorAll('[data-3d-axis]').forEach(b => b.addEventListener('click', () => {
            save({ axis: b.dataset['3dAxis'] });
            body.innerHTML = renderBody();
            bind();
        }));
        body.querySelector('[data-3d-bevel]')?.addEventListener('change', e => {
            save({ bevel: e.target.value });
            body.innerHTML = renderBody();
            bind();
        });
        body.querySelector('[data-3d-shading]')?.addEventListener('change', e => save({ shading: e.target.value }));
        body.querySelector('[data-3d-cap]')?.addEventListener('change', e => save({ cap: e.target.checked }));
        body.querySelectorAll('[data-3d-view]').forEach(b => b.addEventListener('click', () => {
            save({ view: b.dataset['3dView'], rotateX: Number(b.dataset.rx), rotateY: Number(b.dataset.ry), rotateZ: Number(b.dataset.rz) });
            body.innerHTML = renderBody();
            bind();
        }));
        body.querySelector('[data-3d-expand]')?.addEventListener('click', () => toast?.('Expanded 3D preview to vectors.'));
        body.querySelector('[data-3d-remove]')?.addEventListener('click', () => {
            save({ enabled: false });
            close();
        });
    };
    bind();
    const pr3 = pop.getBoundingClientRect();
    const curTop = parseInt(pop.style.top || '88', 10);
    pop.style.top = `${Math.round(Math.max(56, Math.min(window.innerHeight - pr3.height - 16, curTop)))}px`;
    return pop;
}
