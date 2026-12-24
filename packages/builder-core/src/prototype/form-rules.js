// A FormItem's rules (antd Form.Item `rules`): data, checked in order, the first broken one gives the status and the message. The export writes the same check as
// text (codegen FORM_RULES_FILE); form-rules-play.test.js holds the two to the same answers.

/** @typedef {{ required?: boolean, min?: number, max?: number, pattern?: string, type?: 'number', warningOnly?: boolean, message: string }} FormRule */

const empty = value => value === undefined || value === null || value === '' || value === false || (Array.isArray(value) && value.length === 0);

/**
 * @param {FormRule[] | undefined} rules
 * @param {unknown} value
 * @returns {{ status: 'error' | 'warning', message: string } | null}
 */
export function brokenRule(rules, value) {
    for (const rule of rules ?? []) {
        // A value that is not required passes every other rule while empty.
        if (empty(value)) {
            if (!rule.required) continue;
        } else {
            const size = rule.type === 'number' || typeof value === 'number' ? Number(value) : Array.isArray(value) ? value.length : String(value).length;
            const tooSmall = rule.min !== undefined && size < rule.min, tooBig = rule.max !== undefined && size > rule.max;
            const unmatched = rule.pattern !== undefined && !new RegExp(rule.pattern).test(String(value));
            if (!tooSmall && !tooBig && !unmatched) continue;
        }
        return { status: rule.warningOnly ? 'warning' : 'error', message: rule.message };
    }
    return null;
}

const CHECKS = ['required', 'min', 'max', 'pattern'];

/**
 * Why a stored value is no list of rules, or null when it is one. A rule is one check and the message shown when it fails.
 * @param {unknown} rules
 * @returns {string | null}
 */
export function rulesProblem(rules) {
    if (!Array.isArray(rules)) return 'expects a list of rules';
    for (const rule of rules) {
        if (typeof rule !== 'object' || rule === null) return 'expects a list of rules';
        if (typeof rule.message !== 'string' || rule.message === '') return 'every rule needs a message';
        const checks = CHECKS.filter(key => rule[key] !== undefined);
        if (checks.length !== 1) return 'every rule is one check (required, min, max or pattern)';
        if (checks[0] === 'required' && rule.required !== true) return 'required is true';
        if ((checks[0] === 'min' || checks[0] === 'max') && !Number.isFinite(rule[checks[0]])) return `${checks[0]} is a number`;
        if (checks[0] === 'pattern') {
            try { new RegExp(rule.pattern); }
            catch { return 'the pattern is not a regular expression'; }
        }
    }
    return null;
}
