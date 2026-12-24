// Notices in Play (a Notification, a Message): the Show notification action draws the notices of a frame in a stack at an edge of the screen, newest nearest the edge's
// middle, and each leaves after its duration unless the pointer holds it. Pure: the stack's place and the clock that pauses; play.js mounts them.

/**
 * Where the stack at a placement stands in Play: against the screen's edges, as the export's fixed stack does. Its spacing (the distance from the edge, between two
 * notices) and its pile are the template's stylesheet (codegen noticeRules), which Play loads: the stack carries the template's class.
 * @param {string} placement topLeft | topRight | bottomLeft | bottomRight | top | bottom
 */
export function noticeStackStyle(placement) {
    const top = placement.startsWith('top');
    const side = placement.endsWith('Left') ? { left: '0' } : placement.endsWith('Right') ? { right: '0' } : { left: '50%' };
    return { position: 'absolute', ...(top ? { top: '0' } : { bottom: '0' }), ...side };
}

/**
 * Whether a stack piles up: it holds more notices than the threshold its notices say (antd's stack), none when they say none.
 * @param {number} count
 * @param {string | null} threshold
 */
export const noticePiles = (count, threshold) => threshold !== null && count > Number(threshold);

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
