// antd's hasFeedback: a form control in a FormItem shows its status as an icon inside the field. `feedback` picks which built-in glyph stands there.
const STATUSES = ['success', 'warning', 'error'];
const cap = s => s[0].toUpperCase() + s.slice(1);

/** The three glyph layers, inside `parent` when the control's field is a container. */
export const feedbackAnatomy = parent => STATUSES.map(s => ({ id: `feedback${cap(s)}`, kind: 'glyph', glyph: `feedback${cap(s)}`, ...(parent ? { parent } : {}), optional: true, managed: true, shownWhen: { prop: 'feedback', is: s } }));
export const FEEDBACK_PROP = { source: 'literal', type: 'enum', options: ['none', ...STATUSES], default: 'none', dataAttr: true };
export const FEEDBACK_TOKENS = STATUSES.map(s => `feedback-${s}`);
export const FEEDBACK_KINDS = Object.fromEntries(FEEDBACK_TOKENS.map(t => [t, 'color']));
export const FEEDBACK_ROLES = Object.fromEntries(STATUSES.map(s => [`feedback-${s}`, s]));
export const FEEDBACK_DISPLAY = Object.fromEntries(STATUSES.map(s => [`feedback${cap(s)}`, { fill: `feedback-${s}`, size: 'iconSize' }]));
