import { dimensionOfGroup } from '../behavior-engine/validate-schema.js';
import { variableKey } from '../behavior-engine/tokens.js';

// The variables a chart's layers are painted and sized by (pure): the variable of a token of the chart in the collection of its dimension, as bind-tokens finds it for a master's layers.

/**
 * The variable of a token of a template, or null when its dimension has no collection or the collection has no such variable.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the component's binding
 * @param {{ id: string, collectionId: string, name: string }[]} items the document's variables
 * @param {string} token
 */
export function tokenItemOf(template, binding, items, token) {
    const group = Object.keys(template.tokens).find(g => template.tokens[g].includes(token));
    const dimension = group ? dimensionOfGroup(group, template.props) : null;
    const collectionId = dimension ? binding.variables?.[dimension] : null;
    if (!collectionId) return null;
    return items.find(i => i.collectionId === collectionId && variableKey(i.name) === variableKey(token)) ?? null;
}
