// The canvas's wheel pan, smoothed as Lenis smooths a page: the wheel moves a target and the camera closes a share of the distance each frame. The share follows the
// time between frames, so it feels the same at 60 and 120 Hz. A camera found elsewhere than where the last frame left it was moved by something else (fit, zoom, a
// drag): the glide ends there.
const RATE = 0.012; // per millisecond: about 90% of the way in 190 ms
const DONE = 0.5; // screen px

/**
 * @param {{ camera: () => { x: number, y: number }, frame: (fn: () => void) => void, draw: () => void, reduced: () => boolean, now: () => number }} host
 * @returns {(dx: number, dy: number) => void} moves the camera by screen px, over a few frames
 */
export function createSmoothPan({ camera, frame, draw, reduced, now }) {
    let target = null, left = null, last = 0;
    const moved = () => camera().x !== left.x || camera().y !== left.y;
    const step = () => {
        if (moved()) { target = null; return; }
        const at = camera(), time = now(), share = 1 - Math.exp(-RATE * (time - last));
        last = time;
        const near = Math.hypot(target.x - at.x, target.y - at.y) * (1 - share) < DONE;
        at.x = near ? target.x : at.x + (target.x - at.x) * share;
        at.y = near ? target.y : at.y + (target.y - at.y) * share;
        left = { x: at.x, y: at.y };
        if (near) target = null;
        else frame(step);
        draw();
    };
    return (dx, dy) => {
        const at = camera();
        if (reduced()) {
            at.x += dx;
            at.y += dy;
            draw();
            return;
        }
        const running = target !== null && !moved();
        const from = running ? target : at;
        const next = { x: from.x + dx, y: from.y + dy };
        const start = target === null;
        target = next;
        left = { x: at.x, y: at.y };
        if (start) {
            last = now();
            frame(step);
        }
    };
}
