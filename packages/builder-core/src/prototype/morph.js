// Morph (Smart Animate) and Spring easing helpers (mirrors Bleed's `pkg/flow/flow.blood`).
// Pure functions: safe to run in Play DOM, Rust bridge, or export runtimes.

const SPRING_PARAMS = {
    'spring-gentle': { stiffness: 120, damping: 18, mass: 1 },
    'spring-quick': { stiffness: 320, damping: 28, mass: 1 },
    'spring-bouncy': { stiffness: 260, damping: 14, mass: 1 },
};

/**
 * Evaluates a prototype easing function at normalized time `t` in `[0, 1]`.
 * Spring easings use a closed-form damped harmonic oscillator normalized so `f(0) = 0`, `f(1) ≈ 1`.
 * @param {string} kind
 * @param {number} t
 * @returns {number}
 */
export function evalEasing(kind, t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (kind === 'linear') return t;
    if (kind === 'ease-in') return t * t * t;
    if (kind === 'ease-out') return 1 - (1 - t) ** 3;
    if (kind === 'ease-in-out') return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;

    const p = SPRING_PARAMS[kind];
    if (!p) return t;
    const w0 = Math.sqrt(p.stiffness / p.mass);
    const zeta = p.damping / (2 * Math.sqrt(p.stiffness * p.mass));
    // Map normalized t in [0, 1] to ~0.75s physical settling window.
    const s = t * 0.75;
    if (zeta < 1) {
        const wd = w0 * Math.sqrt(1 - zeta * zeta);
        const env = Math.exp(-zeta * w0 * s);
        return 1 - env * (Math.cos(wd * s) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * s));
    }
    const env = Math.exp(-w0 * s);
    return 1 - env * (1 + w0 * s);
}

const buildPathMap = (nodes) => {
    const byId = new Map((nodes || []).map(n => [n.id, n]));
    const map = new Map();
    const pathOf = (n) => {
        const parts = [];
        let cur = n;
        let guard = 0;
        while (cur && guard++ < 64) {
            parts.push(String(cur.name || cur.type || cur.id));
            cur = cur.parentId ? byId.get(cur.parentId) : null;
        }
        return parts.reverse().join('/');
    };
    for (const n of nodes || []) {
        const key = pathOf(n);
        if (!map.has(key)) map.set(key, n);
    }
    return map;
};

const pickProps = (n) => ({
    x: Number(n.x || 0),
    y: Number(n.y || 0),
    w: Number(n.w ?? n.width ?? 0),
    h: Number(n.h ?? n.height ?? 0),
    rotation: Number(n.rotation || 0),
    opacity: n.opacity != null ? Number(n.opacity) : 1,
    radius: Number(n.radius ?? n.cornerRadius ?? 0),
});

/**
 * Matches descendant layers across two frames by hierarchical name path (falling back to exact name).
 * @param {any[]} fromNodes
 * @param {any[]} toNodes
 * @returns {{ key: string, fromId: string, toId: string, from: ReturnType<typeof pickProps>, to: ReturnType<typeof pickProps> }[]}
 */
export function matchMorphLayers(fromNodes, toNodes) {
    const fromPaths = buildPathMap(fromNodes);
    const toPaths = buildPathMap(toNodes);
    const pairs = [];
    const matchedTo = new Set();

    for (const [key, fn] of fromPaths) {
        const tn = toPaths.get(key);
        if (tn && !matchedTo.has(tn.id)) {
            matchedTo.add(tn.id);
            pairs.push({ key, fromId: fn.id, toId: tn.id, from: pickProps(fn), to: pickProps(tn) });
        }
    }
    return pairs;
}

/**
 * Interpolates a matched morph pair at eased progress `p`.
 * @param {{ from: Record<string, number>, to: Record<string, number> }} pair
 * @param {number} p
 */
export function interpolateMorphFrame(pair, p) {
    const lerp = (a, b) => a + (b - a) * p;
    return {
        x: lerp(pair.from.x, pair.to.x),
        y: lerp(pair.from.y, pair.to.y),
        w: lerp(pair.from.w, pair.to.w),
        h: lerp(pair.from.h, pair.to.h),
        rotation: lerp(pair.from.rotation, pair.to.rotation),
        opacity: Math.max(0, Math.min(1, lerp(pair.from.opacity, pair.to.opacity))),
        radius: Math.max(0, lerp(pair.from.radius, pair.to.radius)),
    };
}
