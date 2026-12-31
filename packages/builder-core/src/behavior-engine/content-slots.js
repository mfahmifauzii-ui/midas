// Content slots (pure). A content slot is a frame of a main component that instances fill with their own layers: Figma's slot, a component
// property of type `slot` whose frame carries `propBind.slot`. It is not an icon slot (a managed layer of a template, see managed-layers.js
// and anatomy.js): an icon slot belongs to the engine, a content slot to the instance, and neither borrows the other's rules.
// The studio used to decide all of this inline; it calls these, so the rules can be tested and the generator and the export read the same ones.

/** The height an empty content slot keeps under a vertical holder, in px: the canvas, Play and the export alike. */
const EMPTY_SLOT_FLOOR = 56;

/**
 * Whether a layer holds a slot property: it is the slot's frame in a main component, or the instance's copy of it.
 * @param {{ propBind?: { slot?: string } } | null | undefined} n
 * @returns {boolean}
 */
export function hasSlotProperty(n) {
    return !!n?.propBind?.slot;
}

/**
 * Whether a layer is a content slot of an instance: the copy of a slot frame that an instance fills (it has a source layer). The frame in the
 * main component is not one: nothing is put into it there.
 * @param {{ propBind?: { slot?: string }, sourceId?: string } | null | undefined} n
 * @returns {boolean}
 */
export function isContentSlot(n) {
    return !!(n?.propBind?.slot && n.sourceId);
}

/**
 * The content slot a layer is placed in: the nearest content slot above it, below `rootId` (the instance being read), looking at most `limit`
 * levels up. Null when the layer is not in a slot.
 * @param {{ parentId?: string | null }} node
 * @param {string} rootId
 * @param {(id: string | null | undefined) => any} getNode
 * @param {number} [limit]
 * @returns {any}
 */
export function slotOwnerOf(node, rootId, getNode, limit = 200) {
    for (let p = getNode(node.parentId), i = 0; p && p.id !== rootId && i < limit; p = getNode(p.parentId), i++) {
        if (isContentSlot(p)) return p;
    }
    return null;
}

/**
 * The `sourceId` of the copy of `node` in a placed instance of the component `rootId`. An instance a slot owns, and the layers inside it, stay
 * linked to their own component (its binding is there, and no sync copies it again); every other layer is a copy of the component's layer.
 * @param {any} node @param {string} rootId @param {(id: string) => any} getNode
 */
export function copySourceId(node, rootId, getNode) {
    let inInstance = false;
    // A component's own slot layer has no sourceId, so isContentSlot does not see it: the property and the ownership say it.
    for (let p = node, i = 0; p && p.id !== rootId && i < 200; p = getNode(p.parentId), i++) {
        if (inInstance && p.propBind?.slot && slotKeepsContent(p)) return node.sourceId ?? node.id;
        inInstance ||= !!p.isInstance;
    }
    return node.id;
}

/**
 * How the copy of `node` links back when the component `rootId` is placed. A nested instance with a behaviour of its own (a Button inside a
 * user's component) stays linked to its own component, where its binding is, and holds its place as a swapped instance does (`swapOf`);
 * so do the layers inside it. Every other layer links as copySourceId says. Without a `swapOf` the copy holds none.
 * @param {any} node @param {string} rootId @param {(id: string) => any} getNode
 * @returns {{ sourceId: string | undefined, swapOf?: string }}
 */
export function copyLink(node, rootId, getNode) {
    const sourceId = copySourceId(node, rootId, getNode);
    if (node.id === rootId || sourceId !== node.id) return { sourceId };
    for (let p = node, i = 0; p && p.id !== rootId && i < 200; p = getNode(p.parentId), i++)
        if (p.isInstance && p.behavior && 'props' in p.behavior)
            return p === node ? { sourceId: node.sourceId, swapOf: node.id } : { sourceId: node.sourceId };
    return { sourceId };
}

/**
 * Whether a layer can become a slot: a frame of a main component, so not a component, a component set, an instance or a section, and not
 * inside an instance. `hasHolder` is whether the layer has a main component to hold the property.
 * @param {any} n
 * @param {{ insideInstance: boolean, hasHolder: boolean }} where
 * @returns {boolean}
 */
export function canBeSlot(n, { insideInstance, hasHolder }) {
    return !!n && n.type === 'frame' && !n.component && !n.componentSet && !n.isInstance && !n.isSection && !insideInstance && hasHolder;
}

/**
 * Whether a click on a layer may land on it: it is not inside an instance, or a content slot sits between it and its instance (an instance is
 * closed, only what is in its slots opens). `chain` is the layer then its ancestors, `instanceAt` the index of the first instance in it
 * (-1 for none).
 * @param {{ propBind?: { slot?: string } }[]} chain
 * @param {number} instanceAt
 * @returns {boolean}
 */
export function selectableThroughSlot(chain, instanceAt) {
    return instanceAt < 0 || chain.slice(0, instanceAt).some(hasSlotProperty);
}

/**
 * The layout of the frame a content slot sits in: its container's, or the root's.
 * @param {any} template
 * @param {any} slot
 * @returns {string | undefined}
 */
export function slotHolderLayout(template, slot) {
    return slot.parent === undefined ? template.rootLayout : template.anatomy.find(a => a.id === slot.parent)?.layout;
}

/**
 * The least height an empty content slot keeps, or null when it keeps none: only a slot that hugs, holds nothing and sits in a vertical
 * holder. A slot in a row takes no room, and no slot has a width floor. A box slot (an anatomy frame) has none either. The caller passes an instance's slot layer only:
 * a copy of the main component's slot, or one the sync made inside the instance (a slot in a container a prop shows has no copy, so no sourceId).
 * @param {any} n
 * @param {'w' | 'h'} dim
 * @param {'hug' | 'fill' | 'fixed'} sizing the slot's sizing on that axis
 * @param {number} childCount
 * @param {string | undefined} holderLayout
 * @returns {number | null}
 */
export function emptySlotFloor(n, dim, sizing, childCount, holderLayout) {
    return dim === 'h' && holderLayout === 'vertical' && !!n?.propBind?.slot && !n.behavior?.group && sizing === 'hug' && childCount === 0 ? EMPTY_SLOT_FLOOR : null;
}

/**
 * Makes the instance the owner of a slot: from now on the slot holds what the instance put there (or left there), and a sync from the main
 * component never copies into it. Changes the slot; says whether it did.
 * @param {{ slotOwned?: boolean }} slot
 * @returns {boolean}
 */
export function claimSlot(slot) {
    if (slot.slotOwned) return false;
    slot.slotOwned = true;
    return true;
}

/**
 * Whether a sync keeps exactly what an instance holds in a slot: the instance owns it.
 * @param {{ slotOwned?: boolean } | null | undefined} slot
 * @returns {boolean}
 */
export function slotKeepsContent(slot) {
    return !!slot?.slotOwned;
}

/**
 * Gives a slot back to the main component: the instance stops owning it, so the next sync copies the main component's content into it again.
 * The inverse of claimSlot. Changes the slot; says whether it did.
 * @param {{ slotOwned?: boolean }} slot
 * @returns {boolean}
 */
export function releaseSlot(slot) {
    if (!slot.slotOwned) return false;
    delete slot.slotOwned;
    return true;
}
