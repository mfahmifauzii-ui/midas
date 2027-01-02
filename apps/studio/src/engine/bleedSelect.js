// Universal custom Bleed dropdown menus for all <select> controls inside Midas panels/popovers/HUD.
import { icon } from './uiIcons.js';

const SCOPE_SEL = '#right-panel select, .bd-popover select, #photo-top-bar select, #modal select, .fill-picker select';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let _activeMenu = null;
let _installed = false;

export function closeBleedSelectMenu() {
    if (_activeMenu) {
        _activeMenu.remove();
        _activeMenu = null;
    }
}

function openMenuForSelect(sel) {
    closeBleedSelectMenu();
    if (!sel || sel.disabled) return;
    const opts = [...sel.options];
    if (!opts.length) return;

    const r = sel.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'bd-select-menu';
    menu.setAttribute('role', 'listbox');
    menu.style.minWidth = `${Math.max(Math.round(r.width), 136)}px`;

    menu.innerHTML = opts.map(opt => {
        const selected = opt.value === sel.value;
        return `<button type="button" role="option" class="bd-select-opt${selected ? ' selected' : ''}" aria-selected="${selected}" data-val="${esc(opt.value)}"${opt.disabled ? ' disabled' : ''}>`
            + `<span class="bd-select-chk">${selected ? icon('check', 13) : ''}</span>`
            + `<span>${esc(opt.textContent)}</span>`
            + `</button>`;
    }).join('');

    document.body.appendChild(menu);
    const mr = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - mr.width - 8, Math.round(r.left)));
    const belowTop = Math.round(r.bottom + 4);
    const aboveTop = Math.round(r.top - mr.height - 4);
    const top = (belowTop + mr.height > window.innerHeight - 8 && aboveTop > 8) ? aboveTop : belowTop;
    menu.style.left = `${left}px`;
    menu.style.top = `${Math.max(8, top)}px`;

    menu.addEventListener('click', ev => {
        const btn = ev.target.closest('.bd-select-opt');
        if (!btn || btn.disabled) return;
        const val = btn.dataset.val;
        closeBleedSelectMenu();
        if (sel.value !== val) {
            sel.value = val;
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });

    _activeMenu = menu;
}

export function installBleedSelects() {
    if (_installed || typeof document === 'undefined') return;
    _installed = true;

    document.addEventListener('mousedown', e => {
        if (e.target.closest?.('.bd-select-menu')) return;
        const sel = e.target.closest?.(SCOPE_SEL);
        if (sel && !sel.disabled && e.button === 0) {
            e.preventDefault();
            openMenuForSelect(sel);
            return;
        }
        closeBleedSelectMenu();
    }, true);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && _activeMenu) {
            e.stopPropagation();
            closeBleedSelectMenu();
            return;
        }
        const sel = document.activeElement?.closest?.(SCOPE_SEL);
        if (sel && (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter')) {
            e.preventDefault();
            openMenuForSelect(sel);
        }
    }, true);

    window.addEventListener('resize', closeBleedSelectMenu);
    window.addEventListener('scroll', closeBleedSelectMenu, true);
}
