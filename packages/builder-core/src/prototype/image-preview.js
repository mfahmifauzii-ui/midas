// An Image's preview in Play: a click on a picture whose root says `data-image-preview` opens it over the window, large on the mask, with antd's preview toolbar
// (flip Y, flip X, rotate left, rotate right, zoom out, zoom in, close). In an Image Group it steps through the group's pictures (arrows, the arrow keys, a count). A click on the mask or the close button closes it, and Escape (Play's keys call closeImagePreview). The colours and sizes are the Image's own tokens,
// read off its root (the attribute names their custom properties: mask, text colour, icon size, gap). Play only; the canvas draws the picture.

/** One zoom step (antd's scaleStep 0.5) and its bounds; the export's preview uses the same. */
export const PREVIEW_ZOOM = { step: 0.5, min: 1, max: 50 };
const { step: STEP, min: MIN, max: MAX } = PREVIEW_ZOOM;

/** The toolbar's actions, each a 24-unit path (a stroke in the text colour); the export draws the same. */
export const PREVIEW_ACTIONS = [
    ['flipY', 'M4 12h16M8 8l4-4l4 4M8 16l4 4l4-4'],
    ['flipX', 'M12 4v16M8 8l-4 4l4 4M16 8l4 4l-4 4'],
    ['rotateLeft', 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4'],
    ['rotateRight', 'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4'],
    ['zoomOut', 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4M8 11h6'],
    ['zoomIn', 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4M8 11h6M11 8v6'],
    ['close', 'M6 6l12 12M18 6L6 18'],
];

/** The picture's place in the preview at rest: as fitted, upright, not mirrored. */
export const PREVIEW_REST = { scale: 1, rotate: 0, flipX: false, flipY: false };

/**
 * The CSS transform of the previewed picture (a flip is a negative scale on its axis).
 * @param {{ scale: number, rotate: number, flipX: boolean, flipY: boolean }} at
 */
export function previewTransform(at) {
    return `scale(${at.flipX ? -at.scale : at.scale}, ${at.flipY ? -at.scale : at.scale}) rotate(${at.rotate}deg)`;
}

/**
 * The transform of the previewed picture after an action.
 * @param {{ scale: number, rotate: number, flipX: boolean, flipY: boolean }} at
 * @param {string} action zoomIn, zoomOut, rotateLeft, rotateRight, flipX or flipY
 * @returns {{ scale: number, rotate: number, flipX: boolean, flipY: boolean }}
 */
export function previewStep(at, action) {
    if (action === 'flipX') return { ...at, flipX: !at.flipX };
    if (action === 'flipY') return { ...at, flipY: !at.flipY };
    if (action === 'zoomIn') return { ...at, scale: Math.min(MAX, at.scale + STEP) };
    if (action === 'zoomOut') return { ...at, scale: Math.max(MIN, at.scale - STEP) };
    if (action === 'rotateLeft') return { ...at, rotate: at.rotate - 90 };
    if (action === 'rotateRight') return { ...at, rotate: at.rotate + 90 };
    return at;
}

/** The arrows of a group's preview (antd's PreviewGroup): previous and next, at the sides. */
export const PREVIEW_NAV = { prev: 'M15 5l-7 7l7 7', next: 'M9 5l7 7l-7 7' };

/**
 * The picture a group's preview moves to: one step back or on, no further than the first or the last (antd does not wrap).
 * @param {number} index the picture shown
 * @param {number} count how many the group holds
 * @param {-1 | 1} by
 */
export function groupStep(index, count, by) {
    return Math.min(count - 1, Math.max(0, index + by));
}

/** The URL inside a computed `background-image` (`url("...")`), or null. */
export function urlOfBackground(value) {
    return /url\((['"]?)(.*?)\1\)/.exec(String(value ?? ''))?.[2] ?? null;
}

/**
 * A click in Play: opens the preview of the picture it is on.
 * @param {any} target the clicked element
 * @returns {boolean} whether a preview opened
 */
export function openImagePreview(target) {
    // A press that previews another layer's picture (an upload card's eye) names that layer's class and the preview's tokens.
    const press = target.closest?.('[data-press-preview]');
    const root = press ? press.closest('[data-press-root]')?.querySelector(`.${press.getAttribute('data-press-preview')}`) : target.closest?.('[data-image-preview]');
    const doc = root?.ownerDocument, win = doc?.defaultView;
    if (!root || !win) return false;
    const css = win.getComputedStyle(root);
    // In a group (an Image Group's root), the preview holds every picture of the group that previews, in order.
    const group = press ? null : root.closest('[data-image-group]');
    const roots = group ? [...group.querySelectorAll('[data-image-preview]')].filter(r => r.closest('[data-image-group]') === group) : [root];
    const sources = roots.map(r => urlOfBackground(win.getComputedStyle(r).backgroundImage));
    let index = roots.indexOf(root);
    if (!sources[index]) return false;
    const [mask, fg, iconSize, gap] = (press ? press.getAttribute('data-press-preview-vars') : root.getAttribute('data-image-preview')).split(' ').map(name => css.getPropertyValue(name).trim());
    const host = root.closest('.play-overlay') ?? doc.body;
    const layer = doc.createElement('div');
    layer.setAttribute('data-image-preview-layer', '');
    Object.assign(layer.style, { position: 'fixed', inset: '0', zIndex: 'var(--z-modal)', background: mask, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' });
    const img = doc.createElement('img');
    img.alt = root.getAttribute('aria-label') ?? '';
    Object.assign(img.style, { maxWidth: '100%', maxHeight: '100%', transition: 'transform var(--motion-duration-base) var(--motion-easing-out)' });
    let at = PREVIEW_REST;
    const draw = () => { img.style.transform = previewTransform(at); };
    const bar = doc.createElement('div');
    Object.assign(bar.style, { position: 'absolute', left: '50%', bottom: `calc(${gap} * 4)`, transform: 'translateX(-50%)', display: 'flex', gap: `calc(${gap} * 3)`, padding: gap, color: fg, background: mask, borderRadius: '999px' });
    for (const [action, d] of PREVIEW_ACTIONS) {
        const button = doc.createElement('button');
        button.setAttribute('data-preview-action', action);
        button.setAttribute('aria-label', action);
        Object.assign(button.style, { all: 'unset', cursor: 'pointer', display: 'flex', width: iconSize, height: iconSize });
        button.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
        bar.appendChild(button);
    }
    // A group's preview: the arrows at the sides and the count at the top, as antd's PreviewGroup.
    const count = doc.createElement('div');
    Object.assign(count.style, { position: 'absolute', left: '50%', top: `calc(${gap} * 4)`, transform: 'translateX(-50%)', color: fg });
    const arrows = Object.entries(PREVIEW_NAV).map(([way, d]) => {
        const button = doc.createElement('button');
        button.setAttribute('data-preview-action', way);
        button.setAttribute('aria-label', way === 'prev' ? 'Previous' : 'Next');
        Object.assign(button.style, { all: 'unset', cursor: 'pointer', position: 'absolute', top: '50%', [way === 'prev' ? 'left' : 'right']: `calc(${gap} * 4)`, transform: 'translateY(-50%)', display: 'flex', width: `calc(${iconSize} * 2)`, height: `calc(${iconSize} * 2)`, color: fg, background: mask, borderRadius: '999px' });
        button.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
        return button;
    });
    const show = next => {
        index = next;
        at = PREVIEW_REST;
        img.src = sources[index] ?? '';
        draw();
        count.textContent = `${index + 1} / ${sources.length}`;
        arrows[0].style.opacity = index === 0 ? '0.3' : '1';
        arrows[1].style.opacity = index === sources.length - 1 ? '0.3' : '1';
    };
    layer.previewGo = by => show(groupStep(index, sources.length, by));
    const close = () => layer.remove();
    layer.addEventListener('click', e => {
        e.stopPropagation();
        const action = e.target.closest?.('[data-preview-action]')?.getAttribute('data-preview-action');
        if (action === 'close' || (!action && e.target !== img)) return close();
        if (action === 'prev' || action === 'next') return layer.previewGo(action === 'prev' ? -1 : 1);
        if (action) { at = previewStep(at, action); draw(); }
    });
    layer.append(img, bar, ...(sources.length > 1 ? [count, ...arrows] : []));
    show(index);
    host.appendChild(layer);
    return true;
}

/**
 * Closes the image preview open in a scope (Escape in Play).
 * @param {any} scope the Play overlay
 * @returns {boolean} whether one was open
 */
export function closeImagePreview(scope) {
    const layer = scope.querySelector?.('[data-image-preview-layer]');
    layer?.remove();
    return !!layer;
}

/**
 * The arrow keys of a group's preview open in a scope (Play): left shows the picture before, right the one after.
 * @param {any} scope the Play overlay
 * @param {string} key
 * @returns {boolean} whether a preview took the key
 */
export function stepImagePreview(scope, key) {
    const layer = scope.querySelector?.('[data-image-preview-layer]');
    if (!layer || (key !== 'ArrowLeft' && key !== 'ArrowRight')) return false;
    layer.previewGo(key === 'ArrowLeft' ? -1 : 1);
    return true;
}
