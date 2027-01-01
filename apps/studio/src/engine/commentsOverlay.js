// Pure canvas comment pin & region-box overlay helper (Fase 1).
// Renders positioned pins in screen space and supports pointer hit-testing.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Renders HTML overlay pins & optional region boxes for visible page comments.
 * @param {any[]} comments
 * @param {{ zoom?: number, panX?: number, panY?: number, showResolved?: boolean }} [cam]
 */
export function renderCommentPinsHtml(comments, { zoom = 1, panX = 0, panY = 0, showResolved = false } = {}) {
    return (comments || [])
        .filter(c => showResolved || !c.resolved)
        .map(c => {
            const sx = Math.round(c.x * zoom + panX);
            const sy = Math.round(c.y * zoom + panY);
            const box = c.w > 0 && c.h > 0
                ? `<div class="comment-region" data-comment-pin="${esc(c.id)}" style="position:absolute;left:${sx}px;top:${sy}px;width:${Math.round(c.w * zoom)}px;height:${Math.round(c.h * zoom)}px;border:1.5px dashed var(--accent);border-radius:4px;pointer-events:auto;"></div>`
                : '';
            const badge = `<button type="button" class="comment-pin${c.isAgent ? ' is-agent' : ''}${c.resolved ? ' is-resolved' : ''}" data-comment-pin="${esc(c.id)}" title="${esc(c.authorName)}: ${esc(c.body)}" aria-label="Comment ${c.num}" style="position:absolute;left:${sx}px;top:${sy}px;transform:translate(-50%,-100%);pointer-events:auto;">${c.num}</button>`;
            return box + badge;
        }).join('');
}

/**
 * Hit-tests a canvas-space pointer position `(x, y)` against comment pins (radius `r`).
 * Returns the topmost matching comment or `null`.
 */
export function hitTestCommentPin(comments, x, y, r = 14) {
    for (let i = (comments?.length || 0) - 1; i >= 0; i--) {
        const c = comments[i];
        const dx = x - c.x, dy = y - c.y;
        if (dx * dx + dy * dy <= r * r) return c;
        if (c.w > 0 && c.h > 0 && x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return c;
    }
    return null;
}
