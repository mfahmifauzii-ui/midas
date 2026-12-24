// The plan of one edit to an instance's prop, as data: the instance's next behaviour, the box siblings an exclusive toggle deselects,
// and whether a placeholder picture is used. Pure: the studio applies it inside one transaction.
import { TEMPLATES } from './registry.js';
import { setInstanceValue } from './panel.js';
import { BEHAVIOR_DATA_VERSION } from './data.js';
import { newlyShownIconDefaults } from './anatomy.js';
import { newlyShownImageProps, PLACEHOLDER_IMAGE_ID } from './placeholder-image.js';
import { resolveProps } from './instance-props.js';
import { exclusiveRivals, isBoxSlot, turnsExclusiveOn } from './selection.js';

/**
 * The behaviour an item takes from its owner's Disabled, or null when it stays as it is. `held` names what the owner wrote, so that switching the owner
 * off gives the item back what it had: an item disabled on its own stays disabled.
 * @param {{ behavior?: any }} item
 * @param {boolean} value the owner's disabled
 */
export function inheritedDisabled(item, value) {
    const { held = [], ...behavior } = item.behavior ?? { version: BEHAVIOR_DATA_VERSION, props: {} };
    const ours = held.includes('disabled');
    if (value ? behavior.props.disabled === true : !ours) return null;
    const rest = held.filter(p => p !== 'disabled');
    const next = value ? [...rest, 'disabled'] : rest;
    return { ...behavior, props: { ...behavior.props, disabled: value }, ...(next.length ? { held: next } : {}) };
}

/**
 * @param {object} args
 * @param {{ id: string, sourceId: string, behavior?: any }} args.instance the instance being written
 * @param {{ behavior?: any }} args.master its component (the bound template)
 * @param {string} args.prop
 * @param {unknown} args.value
 * @param {{ propBind?: { slot?: string } } | undefined} args.parent the instance's parent (a box slot holds items that select among each other)
 * @param {{ id: string, sourceId: string, behavior?: any }[]} args.siblings the parent's children
 * @param {boolean} [args.many] the box takes several selected items (holdsMany), so nothing is deselected
 * @param {{ defaultIcon: string | null, roleIcons: object, modes: object }} args.iconDefaults what a newly shown icon slot takes
 * @returns {{ behavior: any, usesPlaceholder: boolean, deselect: { id: string, behavior: any }[] }}
 */
export function planInstanceEdit({ instance, master, prop, value, parent, siblings, many = false, iconDefaults }) {
    let behavior = setInstanceValue(instance, master, prop, value);
    // Writing a prop by hand makes it the instance's own again.
    const held = (instance.behavior?.held ?? []).filter(p => p !== prop);
    const template = master?.behavior?.templateId ? TEMPLATES.get(master.behavior.templateId) : null;
    let usesPlaceholder = false;
    if (template) {
        const before = instance.behavior?.props ?? {};
        const icons = newlyShownIconDefaults(template, before, behavior.props ?? {}, iconDefaults.defaultIcon, iconDefaults.roleIcons, iconDefaults.modes);
        behavior = { ...behavior, props: { ...behavior.props, ...icons } };
        // A slot drawn as a picture (the Card's cover) starts with the bundled placeholder when it turns on with no picture.
        const shown = newlyShownImageProps(template, resolveProps(template, before), resolveProps(template, behavior.props));
        if (shown.length) {
            usesPlaceholder = true;
            behavior = { ...behavior, props: { ...behavior.props, ...Object.fromEntries(shown.map(p => [p, PLACEHOLDER_IMAGE_ID])) } };
        }
    }
    const items = siblings.map(node => ({ node, group: node.sourceId, on: node.behavior?.props?.[prop] === true }));
    const rivals = turnsExclusiveOn(template, prop, value) && isBoxSlot(parent) && !many
        ? exclusiveRivals({ node: instance, group: instance.sourceId }, items)
        : [];
    const deselect = rivals.map(({ node }) => ({ id: node.id, behavior: setInstanceValue(node, master, prop, false) }));
    return { behavior: held.length ? { ...behavior, held } : behavior, usesPlaceholder, deselect };
}
