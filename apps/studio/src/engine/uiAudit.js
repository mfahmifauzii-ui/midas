// Lightweight DOM / a11y audit helper (Fase 8 — mirrors Bleed's `tools/ui-audit` lint checks).
// Checks buttons without accessible names, images without alt text, and duplicate IDs.

/**
 * Runs deterministic accessibility checks on a DOM root (or mock root with `querySelectorAll`).
 * @param {ParentNode | null | undefined} root
 * @returns {{ code: string, message: string }[]}
 */
export function auditDomA11y(root) {
    if (!root?.querySelectorAll) return [];
    const issues = [];
    const seenIds = new Set();

    root.querySelectorAll('[id]').forEach(el => {
        const id = el.getAttribute?.('id');
        if (!id) return;
        if (seenIds.has(id)) issues.push({ code: 'duplicate-id', message: `Duplicate element id="${id}".` });
        seenIds.add(id);
    });

    root.querySelectorAll('button').forEach(btn => {
        const text = (btn.textContent || '').trim();
        const label = btn.getAttribute?.('aria-label') || btn.getAttribute?.('title') || '';
        if (!text && !label) {
            issues.push({ code: 'button-no-name', message: 'Icon button is missing aria-label or title.' });
        }
    });

    root.querySelectorAll('img').forEach(img => {
        if (!img.hasAttribute?.('alt')) {
            issues.push({ code: 'img-no-alt', message: `Image is missing alt attribute.` });
        }
    });

    return issues;
}
