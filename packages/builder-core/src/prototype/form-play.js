// A FormItem's rules in Play, as the export runs them: on the control's change or blur, and when a submit button of the frame is pressed. The value is read from
// what the control draws (dom-tree.js marks it); the result is said by attributes the stylesheet already reads. Element-like objects only.
import { brokenRule } from './form-rules.js';

const ITEMS = '[data-form-rules]';

/** The value of the control a FormItem holds, or undefined when it holds none that has a value. */
export function formValue(item) {
    const box = item.querySelector('.formitem-controlBox');
    if (!box) return undefined;
    const slider = box.querySelector('[data-slider]');
    if (slider) {
        const at = name => Number(slider.getAttribute(name));
        return slider.hasAttribute('data-slider-range') ? [at('data-slider-start'), at('data-slider-value')] : at('data-slider-value');
    }
    const fill = box.querySelector('[data-fill-by]');
    if (fill) return [...fill.children].filter(star => star.hasAttribute(fill.getAttribute('data-fill-by'))).length;
    const code = [...box.querySelectorAll('[data-otp-field]')];
    if (code.length) return code.map(field => field.value).join('');
    const picker = box.querySelector('[data-date-field]');
    if (picker) return [picker.getAttribute('data-date-part'), picker.getAttribute('data-time-part')].filter(Boolean).join(' ');
    const checkedOf = el => el.getAttribute('aria-checked') === 'true';
    const group = box.querySelector('[role="radiogroup"], [role="group"]');
    if (group) return [...group.querySelectorAll('[aria-checked]')].filter(checkedOf).map(el => el.textContent);
    const input = box.querySelector('input:not([data-popup-query]), textarea');
    if (input) return input.hasAttribute('data-committed') && input.value !== '' ? Number(input.value) : input.value;
    if (box.querySelector('[role="option"]')) return [...box.querySelectorAll('[role="option"][aria-selected="true"]')].map(el => el.textContent);
    const single = box.querySelector('[aria-checked]');
    return single ? checkedOf(single) : undefined;
}

/** The message under the control: the item's own help element, made while a rule has something to say. */
function drawHelp(item, message) {
    let help = item.querySelector('[data-form-help]');
    if (!message) return help?.remove();
    const field = item.querySelector('.formitem-fieldBox');
    if (!field) return;
    if (!help) {
        help = item.ownerDocument.createElement('span');
        help.setAttribute('class', 'formitem-helpText');
        help.setAttribute('data-form-help', '');
        field.insertBefore(help, field.querySelector('.formitem-extraText'));
    }
    help.textContent = message;
}

/**
 * Runs one FormItem's rules on what its control holds and draws the result.
 * @returns {boolean} false when a rule is broken (a warning does not stop a submit)
 */
export function checkForm(item) {
    const broken = brokenRule(JSON.parse(item.getAttribute('data-form-rules')), formValue(item));
    // A status or a help the designer set is theirs (antd: an explicit validateStatus or help wins).
    if (!item.hasAttribute('data-help-given')) drawHelp(item, broken?.message);
    if (!item.hasAttribute('data-status-given')) {
        const status = broken?.status ?? 'success';
        item.toggleAttribute('data-is-error', status === 'error');
        item.toggleAttribute('data-is-warning', status === 'warning');
        const control = item.querySelector('[data-status-modes]');
        if (control) {
            const modes = JSON.parse(control.getAttribute('data-status-modes'));
            if (modes[status] !== undefined || modes.default !== undefined) control.setAttribute('data-status', modes[status] ?? modes.default);
        }
        const feedback = item.hasAttribute('data-has-feedback') && item.querySelector('.formitem-controlBox [data-feedback]');
        if (feedback) feedback.setAttribute('data-feedback', status);
    }
    return broken?.status !== 'error';
}

const seen = item => JSON.stringify(formValue(item) ?? null);

/** Keeps what a FormItem's control starts with: nothing is checked before a change. */
export function initForm(item) {
    item.setAttribute('data-form-last', seen(item));
}

/** After an event: each FormItem whose control's value changed runs its rules, if change is its trigger. */
export function formChanged(scope) {
    for (const item of scope.querySelectorAll(ITEMS)) {
        const now = seen(item);
        if (now === item.getAttribute('data-form-last')) continue;
        item.setAttribute('data-form-last', now);
        // A field already in error is checked again as it is edited, so the message leaves as soon as the value is right.
        if (item.getAttribute('data-validate-trigger') === 'change' || item.querySelector('[data-form-help]')) checkForm(item);
    }
}

/** The focus left an element: a FormItem that validates on blur runs its rules when the focus leaves it. */
export function formBlurred(target, related) {
    const item = target.closest?.(ITEMS);
    if (item && item.getAttribute('data-validate-trigger') === 'blur' && !item.contains(related)) checkForm(item);
}

/**
 * A submit button was pressed: every FormItem of the frame runs its rules.
 * @returns {boolean} whether all passed
 */
export function submitForms(scope) {
    return [...scope.querySelectorAll(ITEMS)].map(checkForm).every(Boolean);
}
