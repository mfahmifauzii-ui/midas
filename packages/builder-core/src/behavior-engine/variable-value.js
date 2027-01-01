// The value of a document variable in the modes a layer is read in. The editor's Design panel, the canvas (through the stroke
// and fill colours it writes) and the Behavior engine all read a bound variable through the Rust core (`coreVariableValue`), so a swatch,
// the canvas and Play can never resolve the same variable in different modes.
import { coreVariableValue } from '../core/index.js';

/**
 * Converts a `modeOf(collection)` callback to a plain `{ [collectionId]: modeId }` map for the Rust core.
 * @param {{ collections?: any[] } | undefined} variables
 * @param {(collection: any) => string | undefined} modeOf
 * @returns {Record<string, string>}
 */
export function modesMap(variables, modeOf) {
    /** @type {Record<string, string>} */
    const out = {};
    for (const c of variables?.collections ?? []) {
        const m = modeOf(c);
        if (m !== undefined) out[c.id] = m;
    }
    return out;
}

/**
 * The stored value of a variable in the mode its collection is read in, falling back to the first mode, then to the first mode that has one.
 * @param {{ collections: any[] } | undefined} variables
 * @param {any} item
 * @param {(collection: any) => string | undefined} modeOf
 * @returns {any}
 */
export function valueInMode(variables, item, modeOf) {
    const collection = variables?.collections.find(c => c.id === item.collectionId);
    if (!variables || !collection || !collection.modes.length) return undefined;
    let value = item.values[/** @type {string} */ (modeOf(collection))];
    if (value === undefined) value = item.values[collection.modes[0].id];
    if (value === undefined) value = collection.modes.map((/** @type {{ id: string }} */ m) => item.values[m.id]).find((/** @type {unknown} */ x) => x !== undefined);
    return value;
}

/**
 * Follows a variable to its value via the Rust core. Undefined when the value cannot be reached (missing target, type mismatch, cycle).
 * @param {{ collections: any[], items: any[] } | undefined} variables
 * @param {any} item
 * @param {(collection: any) => string | undefined} modeOf the mode a collection is read in
 * @returns {unknown}
 */
export function variableValue(variables, item, modeOf) {
    if (!variables || !item?.id) return undefined;
    const out = coreVariableValue(variables, item.id, modesMap(variables, modeOf));
    return out === null ? undefined : out;
}
