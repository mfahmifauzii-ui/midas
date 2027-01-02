// Pure HTML builders for Photo mode's left-panel sub-tabs: Channels | History | States.
// Layers tab keeps the existing #layer-tree intact.

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const PHOTO_LEFT_TABS = [
    { id: 'layers', label: 'Layers' },
    { id: 'channels', label: 'Channels' },
    { id: 'history', label: 'History' },
    { id: 'states', label: 'States' },
];

export const DEFAULT_CHANNELS = [
    { id: 'rgb', label: 'RGB', visible: true, color: 'linear-gradient(90deg,#ef4444,#22c55e,#3b82f6)' },
    { id: 'r', label: 'Red', visible: true, color: '#ef4444' },
    { id: 'g', label: 'Green', visible: true, color: '#22c55e' },
    { id: 'b', label: 'Blue', visible: true, color: '#3b82f6' },
    { id: 'a', label: 'Alpha', visible: true, color: 'linear-gradient(135deg,#fff 50%,#6b7280 50%)' },
];

export function renderPhotoLeftSubtabsHtml(activeTab = 'layers') {
    return PHOTO_LEFT_TABS.map(t =>
        `<button type="button" class="photo-subtab${t.id === activeTab ? ' active' : ''}" data-photo-left-tab="${t.id}" role="tab" aria-selected="${t.id === activeTab}">${t.label}</button>`
    ).join('');
}

export function renderChannelsListHtml(channels = DEFAULT_CHANNELS) {
    return channels.map(ch =>
        `<div class="photo-sub-row${ch.visible ? '' : ' is-off'}" data-channel-id="${esc(ch.id)}">` +
        `<span class="photo-ch-swatch" style="background:${esc(ch.color)}"></span>` +
        `<span class="photo-sub-name">${esc(ch.label)}</span>` +
        `<button type="button" class="photo-sub-toggle" data-channel-toggle="${esc(ch.id)}" title="${ch.visible ? 'Hide' : 'Show'} ${esc(ch.label)}">${ch.visible ? 'On' : 'Off'}</button>` +
        `</div>`
    ).join('');
}

export function renderHistoryListHtml(entries = [], activeIndex = -1) {
    if (!entries.length) {
        return '<div class="empty-state">No history states yet.</div>';
    }
    return entries.map((e, i) => {
        const label = typeof e === 'string' ? e : (e?.label || e?.name || `Step ${i + 1}`);
        const active = i === activeIndex;
        return `<button type="button" class="photo-sub-row${active ? ' active' : ''}" data-history-index="${i}">` +
            `<span class="photo-sub-idx">${i + 1}</span>` +
            `<span class="photo-sub-name">${esc(label)}</span>` +
            `</button>`;
    }).join('');
}

export function renderStatesListHtml(states = []) {
    const header = `<div class="photo-sub-actions"><button type="button" class="cmp-btn" data-photo-state-add="1">Save state</button></div>`;
    if (!states.length) {
        return `${header}<div class="empty-state">No layer states saved.</div>`;
    }
    return header + states.map((s, i) =>
        `<div class="photo-sub-row" data-state-index="${i}">` +
        `<span class="photo-sub-name">${esc(s?.name || `State ${i + 1}`)}</span>` +
        `<button type="button" class="photo-sub-toggle" data-photo-state-apply="${i}">Apply</button>` +
        `</div>`
    ).join('');
}
