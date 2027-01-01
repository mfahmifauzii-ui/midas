// Workspace toolkit layout state (Fase 8 — mirrors Bleed's Essentials vs Full Toolkit `⌥⇧T`).
// Controls docked vertical Tool Strip, Options Bar, Panel Strip, optional top Menu Bar, and pinned tools.

export const DEFAULT_WORKSPACE = {
    toolkit: 'essentials', // 'essentials' | 'full'
    showMenuBar: false,
    showToolStrip: false,
    showOptionsBar: false,
    showPanelStrip: false,
    chrome: 'full', // 'full' | 'minimized' | 'canvas-only'
    pinnedTools: ['select', 'frame', 'rect', 'pen', 'text', 'comment'],
};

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
