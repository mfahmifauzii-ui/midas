// Keyboard scope isolation (mirrors Bleed's `apps/editor/key_scope.blood`).
// Prevents shortcuts from hidden studio modes or behind open dialogs from firing unexpectedly.

export const KeyScope = {
    Global: 'global',
    Vector: 'vector',
    Design: 'design',
    Photo: 'photo',
    Code: 'code',
    Develop: 'develop',
    Modal: 'modal',
    TextEdit: 'text-edit',
};

const GLOBAL_FALLTHROUGH = new Set([
    'Mod+KeyK',
    'Mod+Backslash',
    'Mod+Equal',
    'Mod+Minus',
    'Alt+Shift+Digit1',
    'Alt+Shift+Digit2',
    'Alt+Shift+Digit3',
    'Alt+Shift+Digit4',
    'Alt+Shift+Digit5',
    'F6',
    'Shift+F6',
]);

/**
 * Determines the active keyboard scope from current editor state.
 * @param {{ modalOpen?: boolean, editingText?: boolean, mode?: string }} state
 */
export function resolveKeyScope({ modalOpen = false, editingText = false, mode = 'design' } = {}) {
    if (modalOpen) return KeyScope.Modal;
    if (editingText) return KeyScope.TextEdit;
    const m = String(mode || 'design').toLowerCase();
    if (m === 'vector' || m === 'draw') return KeyScope.Vector;
    if (m === 'photo') return KeyScope.Photo;
    if (m === 'code' || m === 'dev') return KeyScope.Code;
    if (m === 'develop') return KeyScope.Develop;
    return KeyScope.Design;
}

/**
 * Returns whether a normalized shortcut combo (e.g. `Mod+KeyK`) may bypass a non-canvas scope.
 * @param {string} combo
 */
export function allowsGlobalFallthrough(combo) {
    return GLOBAL_FALLTHROUGH.has(combo);
}

/**
 * Returns whether a shortcut belonging to `ownerScope` is allowed to run in `activeScope`.
 * @param {string} ownerScope
 * @param {string} activeScope
 * @param {string} [combo]
 */
export function canRunShortcut(ownerScope, activeScope, combo = '') {
    if (activeScope === KeyScope.Modal || activeScope === KeyScope.TextEdit) {
        return ownerScope === activeScope || (combo ? allowsGlobalFallthrough(combo) : false);
    }
    if (ownerScope === KeyScope.Global) return true;
    return ownerScope === activeScope;
}
