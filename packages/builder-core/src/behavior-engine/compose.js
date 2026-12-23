/**
 * What a composed slot (`compose`) writes on the component it holds, from its owner's prop values: the literal props, and the mode NAME of each variable prop
 * (`modes.map[value]`). The studio's sync applies it on the canvas; the export reads the same declaration (codegen composedJsx).
 * @param {any} slot
 * @param {Record<string, unknown>} values the owner's resolved props
 * @returns {{ props: Record<string, unknown>, modes: Record<string, string> }}
 */
export function composedWrites(slot, values) {
    const { props = {}, modes } = slot.compose;
    return {
        props: Object.fromEntries(Object.entries(props).map(([child, own]) => [child, values[own]])),
        modes: modes ? { ...modes.map[String(values[modes.prop])] } : {},
    };
}

/** The mode of a collection by its name, matched as mode names are everywhere (case-insensitively). */
export const modeNamed = (collection, name) => collection?.modes.find(m => String(m.name).trim().toLowerCase() === String(name).trim().toLowerCase());
