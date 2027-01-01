// Canvas comments pure state helpers (matches Bleed's `Comment` pin & region-box model).
// Used by the Studio Comment (C) tool, Tools -> Comments list, and MCP comment sync.

/**
 * Creates a new comment record (point pin when `w === 0 && h === 0`, region box otherwise).
 * @param {any[]} existing
 * @param {{ pageId: string, nodeId?: string | null, x: number, y: number, w?: number, h?: number, authorName: string, body: string, isAgent?: boolean }} input
 */
export function createComment(existing, input) {
    const maxNum = (existing || []).reduce((m, c) => Math.max(m, Number(c.num || 0)), 0);
    return {
        id: `cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        pageId: input.pageId,
        nodeId: input.nodeId ?? null,
        x: Math.round(input.x || 0),
        y: Math.round(input.y || 0),
        w: Math.max(0, Math.round(input.w || 0)),
        h: Math.max(0, Math.round(input.h || 0)),
        num: maxNum + 1,
        authorName: input.authorName || 'User',
        isAgent: Boolean(input.isAgent),
        body: String(input.body || '').trim(),
        replies: [],
        resolved: false,
        createdAt: new Date().toISOString(),
    };
}

/** Filters comments by active page and resolved toggle. */
export function filterComments(comments, { pageId = null, showResolved = false } = {}) {
    return (comments || []).filter(c => (!pageId || c.pageId === pageId) && (showResolved || !c.resolved));
}

/** Appends a threaded reply to a comment immutably. */
export function addReply(comment, { authorName = 'User', body, isAgent = false }) {
    const reply = {
        id: `rpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        authorName,
        isAgent: Boolean(isAgent),
        body: String(body || '').trim(),
        createdAt: new Date().toISOString(),
    };
    return { ...comment, replies: [...(comment.replies || []), reply] };
}

/** Renders a compact HTML thread list using Midas shared inspector primitives. */
export function renderCommentsListHtml(comments, { showResolved = false } = {}) {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const visible = filterComments(comments, { showResolved });
    if (!visible.length) {
        return `<div class="empty-state">No comments on this page.</div>`;
    }
    return visible.map(c =>
        `<div class="inspector-section" data-comment-id="${esc(c.id)}">`
        + `<div class="section-heading" style="display:flex;justify-content:space-between;align-items:center">`
        + `<span>#${c.num} ${esc(c.authorName)}${c.isAgent ? ' <span class="badge">Agent</span>' : ''}</span>`
        + `<button type="button" class="cmp-btn" data-comment-resolve="${esc(c.id)}">${c.resolved ? 'Reopen' : 'Resolve'}</button>`
        + `</div>`
        + `<div class="small-label">${esc(c.body)}</div>`
        + (c.replies?.length ? `<div class="cmp-props" style="margin-top:6px">${c.replies.map(r => `<div class="small-label"><b>${esc(r.authorName)}:</b> ${esc(r.body)}</div>`).join('')}</div>` : '')
        + `</div>`
    ).join('');
}
