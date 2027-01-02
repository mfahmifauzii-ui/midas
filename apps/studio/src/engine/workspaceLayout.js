// Workspace toolkit layout state (Fase 8 — mirrors Bleed's Essentials vs Full Toolkit `⌥⇧T`).
// Controls docked vertical Tool Strip, Options Bar, Panel Strip, optional top Menu Bar, and pinned tools.

export const DEFAULT_WORKSPACE = {
    toolkit: 'essentials', // 'essentials' | 'full'
    showMenuBar: false,
    showToolStrip: false,
    showOptionsBar: false,
    showPanelStrip: false,
    chrome: 'full', // 'full' | 'minimized' | 'canvas-only'
    panels: 'docked', // 'docked' | 'floating'
    pinnedTools: ['select', 'frame', 'rect', 'pen', 'text', 'comment'],
};

export const CUSTOMIZABLE_TOOLS = [
    { id: 'select', label: 'Move / Select' },
    { id: 'hand', label: 'Hand' },
    { id: 'scale', label: 'Scale' },
    { id: 'frame', label: 'Frame' },
    { id: 'section', label: 'Section' },
    { id: 'rect', label: 'Rectangle' },
    { id: 'ellipse', label: 'Ellipse' },
    { id: 'line', label: 'Line' },
    { id: 'pen', label: 'Pen' },
    { id: 'pencil', label: 'Pencil' },
    { id: 'text', label: 'Text' },
    { id: 'comment', label: 'Comment' },
];

/** Toggles between Essentials and Full Toolkit (`⌥⇧T`). */
export function toggleToolkit(state = DEFAULT_WORKSPACE) {
    const nextFull = state.toolkit !== 'full';
    return {
        ...state,
        toolkit: nextFull ? 'full' : 'essentials',
        showMenuBar: nextFull,
        showToolStrip: nextFull,
        showOptionsBar: nextFull,
        showPanelStrip: nextFull,
    };
}

/** Toggles between docked and floating sidebars (`data-panels="floating"`). */
export function toggleFloatingPanels(state = DEFAULT_WORKSPACE) {
    return {
        ...state,
        panels: state.panels === 'floating' ? 'docked' : 'floating',
    };
}

/** Cycles chrome visibility (`⌘\` minimizes or restores panels). */
export function toggleMinimizeChrome(state = DEFAULT_WORKSPACE) {
    return {
        ...state,
        chrome: state.chrome === 'minimized' ? 'full' : 'minimized',
    };
}

/** Adds or removes a tool from the customized toolbar list. */
export function togglePinnedTool(state, toolId) {
    const set = new Set(state.pinnedTools || []);
    if (set.has(toolId)) set.delete(toolId);
    else set.add(toolId);
    return { ...state, pinnedTools: [...set] };
}

/** Renders the Customize Toolbar & Panels modal body using shared panel classes. */
export function renderCustomizeToolbarHtml(state = DEFAULT_WORKSPACE, tools = CUSTOMIZABLE_TOOLS) {
    const pinned = new Set(state.pinnedTools || []);
    const isFloating = state.panels === 'floating';
    const rows = tools.map(t => {
        const on = pinned.has(t.id);
        return `<label class="cmp-prop2"><span class="cmp-lbl" title="${t.label}">${t.label}</span>` +
            `<input type="checkbox" data-ct-tool="${t.id}"${on ? ' checked' : ''} /></label>`;
    }).join('');
    return `<div class="inspector-section">` +
        `<div class="section-heading">Panels</div>` +
        `<label class="cmp-prop2"><span class="cmp-lbl">Floating panels</span>` +
        `<input type="checkbox" data-ct-floating="1"${isFloating ? ' checked' : ''} /></label>` +
        `</div>` +
        `<div class="inspector-section">` +
        `<div class="section-heading">Toolbar tools</div>` +
        `<div class="cmp-props">${rows}</div>` +
        `</div>`;
}
