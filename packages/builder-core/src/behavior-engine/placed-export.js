/**
 * The items a host gives a box take what the studio writes on the box's own: the owner's props the slot propagates, and the value of each item's place (a status, a number,
 * first, last, striped, highlighted). The canvas writes them on every edit; the export has no studio, so it says them while it draws. What the host says on an item wins.
 */

/** The props an item of `slot` takes, as `name: expression` lines over `i` and `count`; empty when the slot writes nothing. */
function placedEntries(template, slot, item) {
    const entries = [];
    const put = (prop, expression) => { if (item.props[prop]) entries.push(`${prop}: ${expression}`); };
    for (const [key, spec] of Object.entries(slot.propagate ?? {})) {
        const from = typeof spec === 'string' ? key : spec.from ?? key, to = typeof spec === 'string' ? spec : spec.prop;
        if (template.props[from]?.source !== 'literal' || (typeof spec !== 'string' && (spec.map !== undefined || spec.value !== undefined || spec.only !== undefined))) continue;
        put(to, typeof spec === 'string' ? from : `${from} === ${JSON.stringify(spec.is)}`);
    }
    const when = (flag, expression) => (flag === undefined ? expression : `${flag} ? ${expression} : undefined`);
    if (slot.statusBy) put(slot.statusBy.prop, `i < ${slot.statusBy.current} ? 'finish' : i === ${slot.statusBy.current} ? ${slot.statusBy.status ?? "'process'"} : 'wait'`);
    if (slot.numberBy) put(slot.numberBy.prop, when(slot.numberBy.when, `String(i + ${slot.numberBy.start ? `Number(${slot.numberBy.start}) + 1` : 1})`));
    if (slot.firstBy) put(slot.firstBy.prop, 'i === 0');
    if (slot.lastBy) put(slot.lastBy.prop, slot.lastBy.unless ? `!${slot.lastBy.unless} && i === count - 1` : 'i === count - 1');
    if (slot.stripeBy) put(slot.stripeBy.prop, `Boolean(${slot.stripeBy.when}) && i % 2 === 1`);
    if (slot.highlightBy) put(slot.highlightBy.prop, `i < Number(${slot.highlightBy.count})`);
    return entries;
}

/**
 * How the box of each slot draws what a host gives it: `wrap(prop)` is the expression in place of the bare prop.
 * @param {any} template
 * @param {{ slot: any, prop: string }[]} boxSlots the slots drawn in a box of their own
 * @param {Map<string, any>} templates the registry
 */
export function placedOf(template, boxSlots, templates) {
    const found = new Map();
    // A box whose export takes items as data (`keyed`, Menu and Tabs and Collapse) builds each item with the owner's props itself.
    if (template.keyed) return found;
    for (const { slot, prop } of boxSlots) {
        const item = slot.accepts?.length === 1 ? templates.get(slot.accepts[0]) : undefined;
        const entries = item ? placedEntries(template, slot, item) : [];
        if (entries.length) found.set(slot.id, `placed(${prop}, (i, count) => ({ ${entries.join(', ')} }))`);
    }
    return found;
}

/** The module function `placed` calls. Undefined stays undefined, so a box with nothing given still draws its starting layers. */
export const PLACED_LINES = [
    '',
    'function placed(node: ReactNode, of: (i: number, count: number) => Record<string, unknown>): ReactNode {',
    '  if (node === undefined || node === null) return node;',
    '  const items = Children.toArray(node);',
    `  return items.map((item, i) => isValidElement(item) && typeof item.type !== 'string' && typeof item.type !== 'symbol' ? cloneElement(item, { ...of(i, items.length), ...(item.props as object) }) : item);`,
    '}',
];
