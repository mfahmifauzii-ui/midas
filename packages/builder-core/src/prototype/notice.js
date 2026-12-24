// Notices in Play (a Notification, a Message): the Show notification action draws the notices of a frame in a stack at an edge of the screen, newest nearest the edge's
// middle, and each leaves after its duration unless the pointer holds it. Pure: the stack's place and the clock that pauses; play.js mounts them.

/**
 * The style of the stack at a placement, `inset` px from the screen's edges (a CSS length).
 * @param {string} placement topLeft | topRight | bottomLeft | bottomRight | top | bottom
 * @param {string} inset
 * @param {string} gap
 */
export function noticeStackStyle(placement, inset, gap) {
    const top = placement.startsWith('top');
    const side = placement.endsWith('Left') ? { left: inset, alignItems: 'flex-start' } : placement.endsWith('Right') ? { right: inset, alignItems: 'flex-end' } : { left: '50%', transform: 'translateX(-50%)', alignItems: 'center' };
    return { position: 'absolute', display: 'flex', flexDirection: top ? 'column' : 'column-reverse', gap, ...(top ? { top: inset } : { bottom: inset }), ...side, pointerEvents: 'none' };
}

/**
 * A notice's time on screen: `duration` seconds, none for 0 (it stays until closed). The clock pauses while the pointer holds the notice (pauseOnHover) and goes on
 * from where it was.
 * @param {number} durationSeconds
 * @param {() => number} now ms
 */
export function noticeClock(durationSeconds, now) {
    const total = durationSeconds > 0 ? durationSeconds * 1000 : null;
    let spent = 0, since = now();
    return {
        /** How long is left, or null when it never leaves. */
        left: () => (total === null ? null : Math.max(0, total - spent - (since === null ? 0 : now() - since))),
        pause() { if (since !== null) { spent += now() - since; since = null; } },
        resume() { if (since === null) since = now(); },
    };
}
