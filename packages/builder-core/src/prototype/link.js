// A row of a table and the checkbox that stands for it (Play). A host (the Table Row) carries `data-link` (its state attribute, `data-selected`) and `data-link-within` (the attribute that marks the cell holding the
// toggle that follows it, `data-selection`). A click on the host or on that toggle brings the other in line; the toggle of a header host (`data-header`) stands for every row of the table, and takes
// the state of them all: on when every row is on, mixed when some are. Nothing here names a template: the attributes say what is linked. Pure over element-like objects.

/** @typedef {{ getAttribute(n: string): string | null, hasAttribute(n: string): boolean, setAttribute(n: string, v: string): void, removeAttribute(n: string): void, closest(sel: string): any, querySelector(sel: string): any, querySelectorAll(sel: string): any }} LinkElement */

/** Writes a toggle's state attributes as a click on it would: its own attribute, the one it clears while mixed, and its aria. */
export function setToggleState(toggle, on, mixed = false) {
    const attr = toggle.getAttribute('data-toggle'), clears = toggle.getAttribute('data-toggle-clears');
    const write = (name, value) => (value ? toggle.setAttribute(name, '') : toggle.removeAttribute(name));
    write(attr, on);
    if (clears) write(clears, mixed);
    toggle.setAttribute(`aria-${toggle.getAttribute('data-toggle-aria') ?? 'checked'}`, mixed ? 'mixed' : String(on));
}

/** The toggle a host holds in its marked cell. */
const toggleOf = host => host.querySelector(`[${host.getAttribute('data-link-within')}] [data-toggle]`);

/** Sets a host's state and the toggle that follows it. */
function setHost(host, on) {
    const attr = host.getAttribute('data-link');
    if (on) host.setAttribute(attr, ''); else host.removeAttribute(attr);
    host.setAttribute('aria-selected', String(on));
    const toggle = toggleOf(host);
    if (toggle) setToggleState(toggle, on);
}

/**
 * Called after a click flipped `clicked` (a host, or the toggle inside a host's marked cell). Brings the host, its toggle, the other rows and the header's toggle in line.
 * @param {LinkElement} clicked
 * @returns {boolean} whether the click was inside a linked host
 */
export function applyLink(clicked) {
    const host = clicked.hasAttribute('data-link') ? clicked : clicked.closest('[data-link]');
    if (!host) return false;
    const attr = host.getAttribute('data-link'), table = host.closest('[role="table"]');
    const rows = table ? Array.from(table.querySelectorAll('[data-link]')) : [host];
    const header = rows.find(r => r.hasAttribute('data-header'));
    if (clicked !== host) {
        // The toggle was clicked: its state is the host's.
        const toggle = toggleOf(host);
        const on = !!toggle && toggle.hasAttribute(toggle.getAttribute('data-toggle'));
        if (host.hasAttribute('data-header')) for (const row of rows) { if (row !== host) setHost(row, on); }
        else setHost(host, on);
    }
    else if (!host.hasAttribute('data-header')) setHost(host, host.hasAttribute(attr));
    // The header's toggle: every body row on, some on, none.
    const toggle = header && toggleOf(header);
    if (toggle) {
        const body = rows.filter(r => r !== header), selected = body.filter(r => r.hasAttribute(attr)).length;
        setToggleState(toggle, body.length > 0 && selected === body.length, selected > 0 && selected < body.length);
    }
    return true;
}
