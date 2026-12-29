/**
 * antd's collapsible Sider in Play: a click on the trigger folds the sider and unfolds it again. What folds with it (menu items and
 * groups, `data-foldable`) takes `data-collapsed`, which the stylesheet's collapsed rules read; the widths are written inline,
 * as Play draws the canvas's own widths there.
 * shortcut: a floating sub menu stays in place, and a collapsed item shows no tooltip.
 * @param {any} target the clicked element
 * @returns {boolean} whether it was a sider trigger
 */
export function applySider(target) {
    const trigger = target.closest?.('[data-sider-trigger]'), root = trigger?.closest('[data-sider-fold]');
    if (!root) return false;
    const box = trigger.parentElement;
    const folded = !root.hasAttribute('data-sider-folded');
    const write = (el, name, on) => (on ? el.setAttribute(name, '') : el.removeAttribute(name));
    write(root, 'data-sider-folded', folded);
    for (const el of box.querySelectorAll('[data-foldable]')) write(el, 'data-collapsed', folded);
    const [shut, open] = root.getAttribute('data-sider-fold').split(' ').map(Number);
    // The first fold remembers the width the sider was drawn at.
    if (folded && !root.hasAttribute('data-sider-open')) root.setAttribute('data-sider-open', String(box.offsetWidth));
    const width = folded ? shut : Number(root.getAttribute('data-sider-open') ?? open);
    for (const el of [box, ...box.querySelectorAll('[data-sider-width]')]) Object.assign(el.style, { width: `${width}px`, minWidth: '0' });
    // The arrows are each other's mirror, so the drawn one turns round.
    const icon = trigger.firstElementChild;
    if (icon) icon.style.transform = icon.style.transform ? '' : 'scaleX(-1)';
    return true;
}
