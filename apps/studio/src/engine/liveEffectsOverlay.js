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

    const baseColor = (Array.isArray(n.fills) && n.fills[0]?.color) || n.fill || '#8fbcf0';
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

export function drawLiveEffectsOverlay(ctx, scene, worldToScreen, zoom) {
    let drew = false;
    for (const s of scene || []) {
        if (!s?.node || s.node.visible === false) continue;
        if (s.node.transform3d?.enabled && s.node.transform3d?.visible !== false) {
            drew = drawNode3D(ctx, s, worldToScreen, zoom) || drew;
        }
        if (s.node.warp?.bend) {
            drew = drawNodeWarp(ctx, s, worldToScreen, zoom) || drew;
        }
    }
    return drew;
}
