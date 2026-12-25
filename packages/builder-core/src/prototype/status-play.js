// A box whose items take their status by place, in Play (a clickable Steps): a click on an item makes it the current one. The items before it finish, it takes the box's
// status (`data-status-at`), the ones after wait, and an item at error keeps it (statusesByIndex, as the canvas writes them). Each item says the state attributes every status
// gives it (`data-status-sets`, dom-tree.js), so the switch needs no template. Element-like objects only.
import { statusesByIndex } from '../behavior-engine/box-status.js';

/** The attribute sets an item says: status -> attribute names. */
function setsOf(item) {
    return Object.fromEntries((item.getAttribute('data-status-sets') ?? '').split(';').filter(Boolean).map(entry => {
        const [status, attrs = ''] = entry.split('=');
        return [status, attrs.split(' ').filter(Boolean)];
    }));
}

/**
 * A click on an item of a status box.
 * @param {any} target the clicked element
 * @returns {boolean} whether it picked an item
 */
export function applyStatusPick(target) {
    const box = target.closest?.('[data-status-pick]');
    if (!box) return false;
    const attr = box.getAttribute('data-status-pick');
    const items = [...box.children].filter(item => item.hasAttribute('data-status-sets'));
    const at = items.findIndex(item => item.contains(target));
    if (at < 0 || items[at].hasAttribute('disabled') || items[at].getAttribute('aria-disabled') === 'true') return false;
    const next = statusesByIndex(at, items.map(item => item.getAttribute(attr) ?? 'wait'), box.getAttribute('data-status-at') ?? 'process');
    items.forEach((item, i) => {
        const sets = setsOf(item);
        for (const name of Object.values(sets).flat()) item.removeAttribute(name);
        for (const name of sets[next[i]] ?? []) item.setAttribute(name, '');
        item.setAttribute(attr, next[i]);
        if (i === at) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
    });
    return true;
}
