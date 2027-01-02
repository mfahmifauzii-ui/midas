// Real-time canvas overlay renderer for Bleed visual effects:
// - 3D Extrude / Revolve projected prism with Lambertian shading
// - Vector Warp (Arc / Arch / Bulge / Flag / Wave) preview outline
// - Corner Smoothing (squircle) overlay indicator

function hexToRgb(hex) {
    const clean = String(hex || '#8fbcf0').replace('#', '');
    if (clean.length === 3) {
        return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)];
    }
    if (clean.length >= 6) {
        return [parseInt(clean.slice(0, 2), 16) || 143, parseInt(clean.slice(2, 4), 16) || 188, parseInt(clean.slice(4, 6), 16) || 240];
    }
    return [143, 188, 240];
}

function shade(rgb, factor) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    return `rgb(${clamp(rgb[0] * factor)}, ${clamp(rgb[1] * factor)}, ${clamp(rgb[2] * factor)})`;
}

function project3D(pt, rx, ry, rz, perspPx, cx, cy) {
    let [x, y, z] = pt;
    // Rotate X
    const cxr = Math.cos(rx), sxr = Math.sin(rx);
    let y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr;
    // Rotate Y
    const cyr = Math.cos(ry), syr = Math.sin(ry);
    let x2 = x * cyr + z1 * syr, z2 = -x * syr + z1 * cyr;
    // Rotate Z
    const czr = Math.cos(rz), szr = Math.sin(rz);
    let x3 = x2 * czr - y1 * szr, y3 = x2 * szr + y1 * czr;
    const scale = perspPx > 0 ? perspPx / Math.max(120, perspPx - z2) : 1;
    return [cx + x3 * scale, cy + y3 * scale, z2];
}

function drawNode3D(ctx, s, worldToScreen, zoom) {
    const n = s.node, t3 = n.transform3d;
    if (!t3?.enabled || t3.visible === false) return false;
    const p0 = worldToScreen(s.box.x, s.box.y);
    const w = s.box.w * zoom, h = s.box.h * zoom;
    const cx = p0.x + w / 2, cy = p0.y + h / 2;
    const rx = ((t3.rotateX ?? -22) * Math.PI) / 180;
    const ry = ((t3.rotateY ?? 28) * Math.PI) / 180;
    const rz = ((t3.rotateZ ?? 0) * Math.PI) / 180;
    const depth = Math.max(2, (t3.depth ?? 48) * zoom * 0.65);
    const persp = (t3.perspective ?? 25) > 0 ? Math.max(260, 1400 - (t3.perspective ?? 25) * 9) : 0;

    const hw = w / 2, hh = h / 2, hd = depth / 2;
    const front = [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]].map(p => project3D(p, rx, ry, rz, persp, cx, cy));
    const back = [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd]].map(p => project3D(p, rx, ry, rz, persp, cx, cy));

    const visFill = Array.isArray(n.fills)
        ? [...n.fills].reverse().find(f => f && f.visible !== false && f.color && f.color !== 'none')
        : null;
    const baseColor = visFill?.color || (!Array.isArray(n.fills) ? n.fill : null);
    if (!baseColor || baseColor === 'none') return false;
    const rgb = hexToRgb(baseColor);
    const lightInt = 0.6 + ((t3.lightIntensity ?? 80) / 100) * 0.55;

    const poly = (pts, fill) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
    };

    ctx.save();
    // Draw back + side faces sorted roughly by average Z
    const faces = [
        { pts: back, shade: 0.55 * lightInt },
        { pts: [front[0], front[1], back[1], back[0]], shade: 0.92 * lightInt }, // top
        { pts: [front[1], front[2], back[2], back[1]], shade: 0.78 * lightInt }, // right
        { pts: [front[2], front[3], back[3], back[2]], shade: 0.62 * lightInt }, // bottom
        { pts: [front[3], front[0], back[0], back[3]], shade: 0.85 * lightInt }, // left
        { pts: front, shade: 1.0 * lightInt },
    ];
    faces.sort((a, b) => {
        const za = a.pts.reduce((s0, p) => s0 + p[2], 0) / 4;
        const zb = b.pts.reduce((s0, p) => s0 + p[2], 0) / 4;
        return za - zb;
    });
    for (const f of faces) {
        if (!t3.cap && (f.pts === front || f.pts === back)) continue;
        poly(f.pts, shade(rgb, f.shade));
    }
    ctx.restore();
    return true;
}

function drawNodeWarp(ctx, s, worldToScreen, zoom) {
    const n = s.node, warp = n.warp;
    if (!warp || !warp.bend) return false;
    const p0 = worldToScreen(s.box.x, s.box.y);
    const w = s.box.w * zoom, h = s.box.h * zoom;
    const amt = (warp.bend / 100) * Math.min(w, h) * 0.45;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    if (warp.style === 'bulge') {
        ctx.quadraticCurveTo(p0.x + w / 2, p0.y - amt, p0.x + w, p0.y);
        ctx.quadraticCurveTo(p0.x + w + amt * 0.6, p0.y + h / 2, p0.x + w, p0.y + h);
        ctx.quadraticCurveTo(p0.x + w / 2, p0.y + h + amt, p0.x, p0.y + h);
        ctx.quadraticCurveTo(p0.x - amt * 0.6, p0.y + h / 2, p0.x, p0.y);
    } else if (warp.style === 'wave' || warp.style === 'flag') {
        ctx.bezierCurveTo(p0.x + w / 3, p0.y - amt, p0.x + (2 * w) / 3, p0.y + amt, p0.x + w, p0.y);
        ctx.lineTo(p0.x + w, p0.y + h);
        ctx.bezierCurveTo(p0.x + (2 * w) / 3, p0.y + h + amt, p0.x + w / 3, p0.y + h - amt, p0.x, p0.y + h);
    } else {
        // Arc / default
        ctx.quadraticCurveTo(p0.x + w / 2, p0.y - amt, p0.x + w, p0.y);
        ctx.lineTo(p0.x + w, p0.y + h);
        ctx.quadraticCurveTo(p0.x + w / 2, p0.y + h - amt, p0.x, p0.y + h);
    }
    ctx.closePath();
    ctx.fillStyle = (Array.isArray(n.fills) && n.fills[0]?.color) || n.fill || '#8fbcf0';
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#1677ff';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
    return true;
}

function drawNodeCornerSmoothing(ctx, s, worldToScreen, zoom) {
    const n = s.node, sm = Number(n.cornerSmoothing || 0);
    const rRaw = Array.isArray(n.radius) ? Number(n.radius[0] || 0) : Number(n.radius || 0);
    if (sm <= 0 || rRaw <= 0) return false;
    const p0 = worldToScreen(s.box.x, s.box.y);
    const w = s.box.w * zoom, h = s.box.h * zoom;
    const r = Math.min(rRaw * zoom, w / 2, h / 2);
    const k = Math.min(0.6, (sm / 100) * 0.55); // squircle tension
    const ext = Math.min(r * (1 + k), Math.min(w, h) / 2);
    const c = r * (0.45 - k * 0.2);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x + ext, p0.y);
    ctx.lineTo(p0.x + w - ext, p0.y);
    ctx.bezierCurveTo(p0.x + w - c, p0.y, p0.x + w, p0.y + c, p0.x + w, p0.y + ext);
    ctx.lineTo(p0.x + w, p0.y + h - ext);
    ctx.bezierCurveTo(p0.x + w, p0.y + h - c, p0.x + w - c, p0.y + h, p0.x + w - ext, p0.y + h);
    ctx.lineTo(p0.x + ext, p0.y + h);
    ctx.bezierCurveTo(p0.x + c, p0.y + h, p0.x, p0.y + h - c, p0.x, p0.y + h - ext);
    ctx.lineTo(p0.x, p0.y + ext);
    ctx.bezierCurveTo(p0.x, p0.y + c, p0.x + c, p0.y, p0.x + ext, p0.y);
    ctx.closePath();
    ctx.strokeStyle = '#1677ff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.restore();
    return true;
}

function drawNodePattern(ctx, s, worldToScreen, zoom) {
    const n = s.node, pat = n.pattern;
    if (!pat || !pat.tile || pat.tile === 'none') return false;
    const p0 = worldToScreen(s.box.x, s.box.y);
    const w = s.box.w * zoom, h = s.box.h * zoom;
    const cell = Math.max(10, 24 * (Number(pat.scale ?? 100) / 100) * zoom);
    const gx = Math.max(0, Number(pat.gapX ?? 8) * zoom * 0.5);
    const gy = Math.max(0, Number(pat.gapY ?? 8) * zoom * 0.5);
    const stepX = cell + gx, stepY = cell + gy;
    const baseColor = (Array.isArray(n.fills) && n.fills[0]?.color) || n.fill || '#1677ff';
    const rgb = hexToRgb(baseColor);

    ctx.save();
    ctx.beginPath();
    ctx.rect(p0.x, p0.y, w, h);
    ctx.clip();
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`;
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.55)`;
    ctx.lineWidth = 0.75;
    let rowIdx = 0;
    for (let y = p0.y; y < p0.y + h + stepY; y += stepY, rowIdx++) {
        const xOff = (pat.tile === 'brick' || pat.tile === 'hex') && (rowIdx % 2 === 1) ? stepX / 2 : 0;
        for (let x = p0.x - stepX; x < p0.x + w + stepX; x += stepX) {
            const cx = x + xOff + cell / 2, cy = y + cell / 2;
            ctx.beginPath();
            if (pat.tile === 'hex') {
                const rad = cell * 0.45;
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i - Math.PI / 6;
                    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
                    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.closePath();
            } else {
                ctx.rect(x + xOff, y, cell, cell);
            }
            ctx.fill();
            ctx.stroke();
        }
    }
    ctx.restore();
    return true;
}

function drawNodeBlendIf(ctx, s, worldToScreen, zoom) {
    const n = s.node, bi = n.blendIf;
    if (!bi) return false;
    const minL = Number(bi.min ?? bi.low ?? 0), maxL = Number(bi.max ?? bi.high ?? 255);
    if (minL <= 0 && maxL >= 255) return false;
    const p0 = worldToScreen(s.box.x, s.box.y);
    const w = s.box.w * zoom, h = s.box.h * zoom;
    const baseColor = (Array.isArray(n.fills) && n.fills[0]?.color) || n.fill || '#8fbcf0';
    const [r, g, b] = hexToRgb(baseColor);
    const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const clipped = lum < minL || lum > maxL;

    ctx.save();
    ctx.strokeStyle = clipped ? '#ef4444' : '#f59e0b';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(p0.x, p0.y, w, h);
    if (clipped) {
        ctx.fillStyle = 'rgba(239,68,68,0.14)';
        ctx.fillRect(p0.x, p0.y, w, h);
    }
    ctx.setLineDash([]);
    ctx.font = '10px Inter, sans-serif';
    const label = `Blend If ${minL}–${maxL}${clipped ? ' (clipped)' : ''}`;
    const tw = ctx.measureText(label).width + 8;
    ctx.fillStyle = clipped ? '#ef4444' : '#f59e0b';
    ctx.fillRect(p0.x, Math.max(0, p0.y - 16), tw, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, p0.x + 4, Math.max(11, p0.y - 5));
    ctx.restore();
    return true;
}

export function drawLiveEffectsOverlay(ctx, scene, worldToScreen, zoom) {
    let drew = false;
    for (const s of scene || []) {
        if (!s?.node || s.node.visible === false) continue;
        if (s.node.pattern?.tile && s.node.pattern.tile !== 'none') {
            drew = drawNodePattern(ctx, s, worldToScreen, zoom) || drew;
        }
        if (Number(s.node.cornerSmoothing || 0) > 0) {
            drew = drawNodeCornerSmoothing(ctx, s, worldToScreen, zoom) || drew;
        }
        if (s.node.blendIf) {
            drew = drawNodeBlendIf(ctx, s, worldToScreen, zoom) || drew;
        }
        if (s.node.transform3d?.enabled && s.node.transform3d?.visible !== false) {
            drew = drawNode3D(ctx, s, worldToScreen, zoom) || drew;
        }
        if (s.node.warp?.bend) {
            drew = drawNodeWarp(ctx, s, worldToScreen, zoom) || drew;
        }
    }
    return drew;
}
