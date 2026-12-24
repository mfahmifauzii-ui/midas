// Builds template masters and their instances through the part generator (builder-core), for the fixture scripts: no template part is
// written by hand. A master is a frame the generator completes; an instance is a copy of that master's layers for the instance's props,
// with the icons the props place in its managed slots.
import { applyTemplateToFrame, instanceOf } from '../packages/builder-core/src/behavior-engine/template-master.js';
import { iconSlotBindings, iconSlotTargets } from '../packages/builder-core/src/behavior-engine/icon-slot.js';
import { iconNodes } from '../packages/builder-core/src/behavior-engine/icon-set.js';
import { fixBoundAxes } from '../packages/builder-core/src/geometry/autolayout.js';

/**
 * A master: `frame` becomes the component, and the generator gives it the layers its template needs (each bound to its variables).
 * Returns the master and its layers, the frame first. A problem the generator reports is an error: no fixture is written half built.
 * @param {{ template: any, frame: any, binding: { variables: Record<string, string> }, variables: { collections: any[], items: any[] } }} opts
 */
export function generatedMaster({ template, frame, binding, variables }) {
    const { created, problems } = applyTemplateToFrame(template, { frame, children: [], binding, variables, idOf: key => `${frame.id}-${key}` });
    if (problems.length) throw new Error(`${frame.name}: the generator reports ${problems.map(p => p.reason).join(', ')}`);
    return [frame, ...created];
}

/**
 * An instance of a master for these props: copies of the master's layers with the visibility and text the props say, the root at (x, y)
 * under `parentId`. The copies' ids follow the master's: the root is `id`, a layer `<id>-<key>`, and a managed slot `<id>-<slot>`.
 * @param {{ template: any, master: any[], props: Record<string, unknown>, id: string, varModes?: Record<string, string>, x?: number, y?: number, parentId?: string | null, name?: string }} opts
 */
export function generatedInstance({ template, master, props, id, varModes = {}, x = 0, y = 0, parentId = null, name = null }) {
    const [root, ...layers] = master;
    const idFor = src => {
        if (typeof src === 'object') return `${id}-${src.name}`;
        if (src === root.id) return id;
        return `${id}-${src.slice(root.id.length + 1)}`;
    };
    const copies = instanceOf(template, root, layers, props, { id: idFor, varModes });
    copies[0] = { ...copies[0], x, y, parentId, ...(name ? { name } : {}) };
    return copies;
}

/** The outlines of the fixtures' icons: closed shapes, so a fill draws the icon they are named after (an open line filled is a lopsided block). */
const FIXTURE_ICONS = {
    check: [[2.5, 12.5], [5, 10], [9.5, 14.5], [19, 5], [21.5, 7.5], [9.5, 19.5]],
    arrow: [[3, 10.5], [15, 10.5], [10.5, 6], [12.5, 4], [20.5, 12], [12.5, 20], [10.5, 18], [15, 13.5], [3, 13.5]],
};

/**
 * An icon component in a file's Components page, built as the product builds its own (iconNodes): a tight filled path that scales with its frame,
 * so a slot smaller than 24px shrinks it instead of cutting it. The frame is `id`, its path `<id>-path`.
 */
export function iconComponent(id, name, x) {
    const points = FIXTURE_ICONS[name].map(([px, py]) => ({ x: px, y: py }));
    const [root, path] = iconNodes({ name, role: 'fixture', points, closed: true }, key => (key.endsWith('/path') ? `${id}-path` : id));
    return [{ ...root, x, y: 40 }, path];
}

/** The nested instance a managed slot holds: the icon's own copy, with the engine's icon slot bindings (fill, stroke and size). */
function iconInstance(slotId, componentId, components, disabled, template, fg, fgDisabled, size) {
    const copies = components.filter(c => c.id === componentId || c.parentId === componentId);
    const map = new Map(copies.map(c => [c.id, `${slotId}-ic-${c.id}`]));
    const layers = copies.map(c => ({
        id: map.get(c.id), fillIndexes: (c.fills || []).flatMap((f, i) => (f.visible !== false ? [i] : [])), stroke: !!c.stroke && c.strokeWidth > 0,
    }));
    const names = Object.fromEntries(Object.entries(iconSlotTargets(template)).map(([role, target]) => [role, target.name]));
    const plan = iconSlotBindings({ fg, fgDisabled, size, disabled, names, layers });
    const nodes = copies.map(c => {
        const bound = plan.layers.find(l => l.id === map.get(c.id)).vars;
        const isRoot = c.id === componentId;
        return {
            ...c, id: map.get(c.id), parentId: isRoot ? slotId : map.get(c.parentId), component: false, isInstance: isRoot, sourceId: c.id,
            overrides: {}, version: 0, ...(isRoot ? { x: 0, y: 0, layoutSizingH: 'fill', layoutSizingV: 'fill' } : {}),
            ...(Object.keys(bound).length ? { vars: bound } : {}),
        };
    });
    return { nodes, slotVars: plan.slot };
}

/**
 * Puts an icon component in each managed slot the instance shows and names one: the slot holds the icon's instance, filling it. A slot
 * with no icon chosen keeps its box and draws nothing (the editor's rule). `picks` names the slot and the icon component for each.
 * Returns the copies with the icon nodes added.
 * @param {{ slot: string, component: string | null }[]} picks
 * @param {any[]} components the icon components the picks name
 */
export function withIcons(copies, picks, id, components, template, disabled, fg, fgDisabled, size) {
    const nested = [];
    for (const { slot, component } of picks) {
        const layer = copies.find(c => c.behavior?.slot === slot);
        if (!layer || !component) continue;
        const content = iconInstance(layer.id, component, components, disabled, template, fg, fgDisabled, size);
        Object.assign(layer, { layout: 'horizontal', padding: 0, gap: 0, padT: 0, padR: 0, padB: 0, padL: 0, fills: [], clip: true, vars: content.slotVars });
        fixBoundAxes(layer);
        nested.push(...content.nodes);
    }
    return [...copies, ...nested];
}
