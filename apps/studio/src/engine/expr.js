// Safe numeric math expression evaluator for inspector fields (matches Bleed's `pkg/geom/expr.blood`).
// Supports `+ - * / ( )`, units (`px`, `deg`, `°`, `%`), variables (`w`, `h`, `x`, `y`), and relative ops (`+16`, `-8`, `*2`, `/2`, `50%`).
// Never uses `eval` or `Function`.

/**
 * Evaluates a numeric expression string against `current` and optional node dimensions `vars`.
 * Returns `null` if the input is empty or invalid.
 * @param {string | number} raw
 * @param {number} [current]
 * @param {{ w?: number, h?: number, x?: number, y?: number }} [vars]
 * @returns {number | null}
 */
export function evalNumericExpr(raw, current = 0, vars = {}) {
    let s = String(raw ?? '').trim().toLowerCase();
    if (!s) return null;
    // Strip common display units.
    s = s.replace(/(px|deg|°|x)\b/g, '').replace(/\s+/g, '');
    // Relative shorthand: `+16`, `-8`, `*2`, `/2` apply to `current`.
    if (/^[+\-*/]/.test(s) && !/^-\d+(\.\d+)?$/.test(s)) {
        if (s[0] === '+' || s[0] === '*' || s[0] === '/') {
            s = `${current}${s}`;
        } else if (s[0] === '-' && Number.isFinite(current)) {
            s = `${current}${s}`;
        }
    }
    // Trailing single percentage like `50%` means 50% of `current`.
    const pctOnly = s.match(/^(-?\d+(?:\.\d+)?)%$/);
    if (pctOnly) return current * (parseFloat(pctOnly[1]) / 100);
    // Replace inline `N%` with `(N/100)`.
    s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
    // Substitute known dimension variables.
    const map = { w: vars.w ?? current, h: vars.h ?? current, x: vars.x ?? current, y: vars.y ?? current };
    s = s.replace(/\b([whxy])\b/g, (_, k) => String(Number.isFinite(map[k]) ? map[k] : 0));

    // Recursive descent parser for arithmetic expressions.
    let pos = 0;
    const peek = () => s[pos];
    const parseExpr = () => {
        let left = parseTerm();
        while (peek() === '+' || peek() === '-') {
            const op = s[pos++];
            const right = parseTerm();
            left = op === '+' ? left + right : left - right;
        }
        return left;
    };
    const parseTerm = () => {
        let left = parseFactor();
        while (peek() === '*' || peek() === '/') {
            const op = s[pos++];
            const right = parseFactor();
            if (op === '/' && right === 0) return NaN;
            left = op === '*' ? left * right : left / right;
        }
        return left;
    };
    const parseFactor = () => {
        if (peek() === '+') { pos++; return parseFactor(); }
        if (peek() === '-') { pos++; return -parseFactor(); }
        if (peek() === '(') {
            pos++;
            const val = parseExpr();
            if (peek() !== ')') return NaN;
            pos++;
            return val;
        }
        const m = s.slice(pos).match(/^(\d+(?:\.\d+)?)/);
        if (!m) return NaN;
        pos += m[1].length;
        return parseFloat(m[1]);
    };

    const result = parseExpr();
    if (pos !== s.length || !Number.isFinite(result)) return null;
    return result;
}
