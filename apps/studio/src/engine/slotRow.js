// The row of a content slot in the instance's Design panel (markup only). The "Add instances" button says what the slot holds; Clear and Reset sit
// beside it as small actions. Clear shows while the slot holds layers. Reset shows while the instance owns the slot (it edited it), so there is
// something to give back: the main component's content is copied in again.
// @param {{ slotId: string, count: number, owned: boolean, esc: (text: string) => string, icons: { plus: string, clear: string, reset: string, minus: string } }} input
// @param {boolean} [isBehavior] if true, uses Behavior panel specific markup (no reset, minus on hover)
// @returns {string}
import { slotCountLabel } from '@midas/builder-core';

export function slotRowHtml({ slotId, count, owned, esc, icons, isBehavior } = {}) {
    const id = esc(slotId);
    if (isBehavior) {
        const add = `<button class="cmp-slot add" data-bp-action="slot-contents" data-bp-slot="${id}" title="Manage slot contents"><span>${esc(slotCountLabel(count))}</span><i>${icons.plus}</i></button>`;
        const clear = count > 0 ? `<button class="ui-icon-button small behavior-only-minus" data-bp-action="slot-clear" data-bp-slot="${id}" title="Clear slot" aria-label="Clear slot">${icons.minus}</button>` : '';
        return add + clear;
    }
    const add = `<button class="cmp-slot add" data-slot-add="${id}" title="Add instances to this slot"><span>${esc(slotCountLabel(count))}</span><i>${icons.plus}</i></button>`;
    const clear = count > 0 ? `<button class="ui-icon-button small" data-slot-clear="${id}" title="Clear slot" aria-label="Clear slot">${icons.clear}</button>` : '';
    const reset = owned ? `<button class="ui-icon-button small" data-slot-reset="${id}" title="Reset slot" aria-label="Reset slot">${icons.reset}</button>` : '';
    return add + clear + reset;
}

/**
 * The row of an image slot (a Card's cover) in the component's slot properties: its name and kind, with no control. Its picture is edited where the layer is: clicking the row
 * selects the cover layer, whose Fill section (and the Behavior tab's Cover row) edit the same picture.
 * @param {{ name: string, layerId: string | null, esc: (text: string) => string, icon: string }} input `icon`: the kind's icon markup
 * @returns {string}
 */
export function imageSlotRowHtml({ name, layerId, esc, icon }) {
    const select = layerId ? ` data-select-layer="${esc(layerId)}" role="button" tabindex="0" title="Select the layer to edit its Fill"` : '';
    return `<div class="cmp-prop2"${select}><span title="${esc(name)}">${icon} ${esc(name)}</span><div class="cmp-ctl"><span class="small-label">Image</span></div></div>`;
}
