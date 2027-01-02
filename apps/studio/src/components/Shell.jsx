// Static editor shell. The engine (src/engine/midas.js) finds these elements by id/class
// and fills panels, inspector and dialogs imperatively, so these components render once
// and never re-render.

// The desktop app is the Tauri window (window.__TAURI__ is injected before the studio mounts); the web build is unchanged.
const desktopApp = typeof window !== 'undefined' && !!window.__TAURI__;

export function Topbar({ user }) {
    return (
        <header className="topbar">
            <div className="brand-section">
                <button className="brand" id="main-menu" aria-label="Midas menu" title="Midas menu">
                    <svg width="20" height="20" viewBox="0 0 32 32"><path d="M4 28V6h6.5L16 17.5 21.5 6H28v22h-5.5V15.5L18 26h-4l-4.5-10.5V28Z" fill="currentColor" /></svg>
                </button>
                <button className="ui-icon-button hidden" id="go-home" title="All files" aria-label="All files" data-icon="house"></button>
                <span className="mini-file-name" id="mini-file-name">Untitled</span>
                <button className="ui-icon-button" id="toggle-left" title="Toggle layers panel" aria-label="Toggle layers panel" data-icon="panel"></button>
            </div>
            <div className="file-breadcrumb hidden" aria-hidden="true">
                <button className="crumb-link" id="crumb-home" title="Back to all files">Workspace</button>
                <span className="crumb-slash">/</span>
                <button id="file-name" title="Rename document">Untitled</button>
                {!desktopApp && <span className="save-indicator" id="save-indicator"><i></i> Saved</span>}
            </div>
            <div className="top-actions">
                {desktopApp && <span className="save-indicator" id="save-indicator"><i></i> Saved</span>}
                <div className="peer-stack" id="peer-stack" aria-label="Active collaborators"></div>
                <div className="avatar-split">
                    <button className="avatar" id="profile" title={user?.name || 'Account'}>{(user?.name || user?.email || 'M').trim().charAt(0).toUpperCase()}</button>
                    <button className="ui-icon-button split-caret" id="profile-caret" title="Account menu" aria-label="Account menu" data-icon="chevronDown"></button>
                </div>
                <div className="play-split">
                    <button className="share-button play-button" id="play" aria-label="Play" title="Play (Alt+Enter)" data-icon="play"></button>
                    <button className="ui-icon-button split-caret" id="play-caret" title="Preview options" aria-label="Preview options" data-icon="chevronDown"></button>
                </div>
                <button className="share-button primary-share" id="share" title="Save a portable Midas file">Share</button>
            </div>
            <nav className="toolkit-menubar" id="toolkit-menubar" aria-label="Menu bar">
                {['File', 'Edit', 'View', 'Object', 'Vector', 'Photo', 'Type', 'Select', 'Filter', 'Window', 'Help'].map(m => (
                    <button key={m} type="button" className="tmb-btn" data-menubar-menu={m.toLowerCase()} aria-haspopup="menu">{m}</button>
                ))}
                <div className="tmb-dropdown hidden" id="tmb-dropdown" role="menu"></div>
            </nav>
            <div className="toolkit-options-bar" id="toolkit-options-bar" role="toolbar" aria-label="Options bar">
                <span className="tob-badge" id="tob-mode">Design</span>
                <span className="tob-sep"></span>
                <span className="tob-tool" id="tob-tool">Move (V)</span>
                <span className="tob-sep"></span>
                <button type="button" className="tob-btn" data-tob-action="frame">Frame</button>
                <button type="button" className="tob-btn" data-tob-action="group">Group</button>
                <button type="button" className="tob-btn" data-tob-action="auto-layout">Auto Layout</button>
                <button type="button" className="tob-btn" data-tob-action="component">Component</button>
                <button type="button" className="tob-btn" data-tob-action="lint">Lint</button>
                <span className="tob-spacer"></span>
                <button type="button" className="tob-btn" data-tob-action="floating">Floating</button>
                <button type="button" className="tob-btn" data-tob-action="essentials">Essentials</button>
            </div>
        </header>
    );
}

export function LeftRail() {
    return (
        <nav className="left-rail" aria-label="Sidebar">
            <button className="rail-btn active" data-rail="design" title="File & Layers" aria-label="File">
                <span className="rail-ico" data-icon="layers"></span>
                <span className="rail-lbl">File</span>
            </button>
            <button className="rail-btn" data-rail="agents" title="AI Agents (MCP)" aria-label="Agents">
                <span className="rail-ico" data-icon="sparkles"></span>
                <span className="rail-lbl">Agents</span>
            </button>
            <button className="rail-btn" data-rail="assets" title="Assets & Components" aria-label="Assets">
                <span className="rail-ico" data-icon="component"></span>
                <span className="rail-lbl">Assets</span>
            </button>
            <button className="rail-btn" data-rail="plugins" title="Tools & Plugins" aria-label="Tools">
                <span className="rail-ico" data-icon="puzzle"></span>
                <span className="rail-lbl">Tools</span>
            </button>
            <button className="rail-btn" data-rail="variables" title="Variables" aria-label="Variables">
                <span className="rail-ico" data-icon="variable"></span>
                <span className="rail-lbl">Variables</span>
            </button>
            <div className="rail-foot">
                <button className="ui-icon-button small" id="rail-feedback" title="Send feedback" aria-label="Send feedback" data-icon="comment"></button>
                <button className="ui-icon-button small" id="rail-settings" title="Settings" aria-label="Settings" data-icon="sliders"></button>
            </div>
        </nav>
    );
}

export function LeftPanel() {
    return (
        <aside className="left-panel" id="left-panel" aria-label="Pages and layers">
            <div className="left-heading">
                <div className="lh-text">
                    <div className="lh-row">
                        <span id="left-heading-title" title="Double-click to rename">Design file</span>
                        <button className="lh-chev" id="left-heading-menu" title="File options" aria-label="File options" aria-haspopup="menu" data-icon="chevronDown"></button>
                    </div>
                    <small id="left-heading-folder"></small>
                </div>
            </div>
            <div className="layer-search-box hidden" id="layer-search-box">
                <div className="layer-search" id="layer-search">
                    <span data-icon="search"></span>
                    <input id="search-layers" placeholder="Find…" aria-label="Find layers and text" autoComplete="off" spellCheck="false" />
                    <button className="ui-icon-button small" id="search-options" title="Search options" aria-label="Search options" data-icon="sliders"></button>
                    <button className="ui-icon-button small" id="search-close" title="Close search (Esc)" aria-label="Close search" data-icon="close"></button>
                </div>
                <div className="search-replace hidden" id="search-replace">
                    <label className="replace-field"><span data-icon="arrowRight"></span><input id="replace-layers" placeholder="Replace with…" aria-label="Replace with" autoComplete="off" spellCheck="false" /></label>
                    <div className="replace-actions">
                        <button className="wide-button" id="replace-one" title="Replace the selected result (Enter)">Replace</button>
                        <button className="wide-button" id="replace-all" title="Replace every result (Ctrl+Enter)">Replace all</button>
                    </div>
                </div>
            </div>
            <div id="search-results" className="search-results hidden" role="listbox" aria-label="Search results"></div>
            <div className="pages-heading" id="pages-heading"><span>Pages</span><span className="pages-actions"><button className="ui-icon-button small" id="search-button" title="Find layers (Ctrl+F)" aria-label="Find layers" data-icon="search"></button><button className="ui-icon-button small" id="add-page" title="Add page" aria-label="Add page" data-icon="plus"></button></span></div>
            <div id="page-list" className="page-list"></div>
            <div className="pages-split" id="pages-split" role="separator" aria-orientation="horizontal" aria-label="Resize pages panel" title="Drag to resize"></div>
            <div className="layers-heading" id="layers-heading"><span id="tree-heading">Layers</span><span className="muted" id="layer-count"></span><button className="ui-icon-button small" id="collapse-layers" title="Collapse all layers" aria-label="Collapse all layers" data-icon="collapse"></button></div>
            <div id="photo-left-subtabs" className="photo-left-subtabs hidden" role="tablist" aria-label="Photo panel views"></div>
            <div id="photo-sub-panel" className="photo-sub-panel hidden" role="tabpanel"></div>
            <div id="layer-tree" className="layer-tree" role="tree" aria-label="Layers"></div>
            <div id="assets-panel" className="assets-panel hidden"></div>
            <div id="agents-panel" className="assets-panel agents-panel hidden"></div>
            <div id="tools-subnav" className="tools-subnav hidden" role="tablist" aria-label="Tools views">
                <button type="button" className="tools-subtab" data-tools-tab="find" role="tab">Find</button>
                <button type="button" className="tools-subtab" data-tools-tab="lint" role="tab">Lint</button>
                <button type="button" className="tools-subtab" data-tools-tab="history" role="tab">History</button>
                <button type="button" className="tools-subtab" data-tools-tab="comments" role="tab">Notes</button>
                <button type="button" className="tools-subtab active" data-tools-tab="plugins" role="tab">Plugins</button>
            </div>
            <div id="tools-subview" className="tools-subview hidden" role="tabpanel"></div>
            <div id="plugins-panel" className="assets-panel plugins-panel hidden"></div>
            <div className="left-footer">
                <div className="engine-dot"></div>
                <span id="engine-label">Starting renderer</span>
                <button className="ui-icon-button small" id="settings" title="Editor settings" aria-label="Editor settings" data-icon="sliders"></button>
            </div>
        </aside>
    );
}

const TOOL_GROUPS = [
    {
        id: 'select',
        items: [
            ['select', 'Move (V)', 'Move', 'cursor'],
            ['hand', 'Hand (H)', 'Hand', 'hand'],
            ['scale', 'Scale (K)', 'Scale', 'scale'],
        ],
    },
    {
        id: 'frame',
        items: [
            ['frame', 'Frame (F)', 'Frame', 'frame'],
            ['section', 'Section (⇧S)', 'Section', 'section'],
        ],
    },
    {
        id: 'shape',
        items: [
            ['rect', 'Rectangle (R)', 'Rectangle', 'rect'],
            ['ellipse', 'Ellipse (O)', 'Ellipse', 'ellipse'],
            ['line', 'Line (L)', 'Line', 'line'],
        ],
    },
    {
        id: 'pen',
        items: [
            ['pen', 'Pen (P) · click points, Enter to finish', 'Pen', 'pen'],
            ['pencil', 'Pencil (⇧P)', 'Pencil', 'pencil'],
        ],
    },
];

const SINGLE_TOOLS = [
    ['text', 'Text (T)', 'Text', 'text'],
];

const PHOTO_TOOLS = [
    ['marqueeRect', 'Marquee select', 'Marquee', 'rect'],
    ['lasso', 'Lasso select', 'Lasso', 'pen'],
    ['subjectSelect', 'Select subject', 'Select subject', 'sparkles'],
    ['brush', 'Brush', 'Brush', 'brush'],
    ['eraser', 'Eraser', 'Eraser', 'trash'],
    ['dodge', 'Dodge / Burn', 'Dodge', 'sun'],
    ['cloneStamp', 'Clone stamp', 'Clone stamp', 'copy'],
    ['healing', 'Spot healing', 'Healing', 'wand'],
    ['liquify', 'Liquify warp', 'Liquify', 'spline'],
];

export function CanvasArea() {
    return (
        <section className="canvas-area" id="canvas-area" aria-label="Design canvas">
            <div className="toolkit-tool-strip" id="toolkit-tool-strip" role="toolbar" aria-orientation="vertical" aria-label="Vertical tools">
                {[
                    ['select', 'Move (V)', 'cursor'],
                    ['hand', 'Hand (H)', 'hand'],
                    ['scale', 'Scale (K)', 'scale'],
                    ['frame', 'Frame (F)', 'frame'],
                    ['rect', 'Rectangle (R)', 'rect'],
                    ['ellipse', 'Ellipse (O)', 'ellipse'],
                    ['line', 'Line (L)', 'line'],
                    ['pen', 'Pen (P)', 'pen'],
                    ['pencil', 'Pencil (⇧P)', 'pencil'],
                    ['text', 'Text (T)', 'text'],
                    ['comment', 'Comment (C)', 'comment'],
                ].map(([id, title, ico]) => (
                    <button key={id} type="button" className={'tts-btn' + (id === 'select' ? ' active' : '')} data-tool={id} title={title} aria-label={title} data-icon={ico}></button>
                ))}
            </div>
            <div className="canvas-world" id="canvas-world"></div>
            <canvas id="scene" aria-label="Editable design canvas"></canvas>
            <canvas id="overlay" tabIndex={0} aria-label="Canvas interaction area"></canvas>
            <div className="canvas-topline hidden" aria-hidden="true">
                <span className="canvas-crumb" id="canvas-page-name">Design exploration</span>
                <button className="canvas-pill" id="canvas-status"><i></i><span>All changes saved to your workspace</span></button>
            </div>
            <div className="photo-top-bar hidden" id="photo-top-bar" role="toolbar" aria-label="Photo quick actions">
                <button type="button" className="ptb-btn" data-ptb-action="remove-bg">Remove BG</button>
                <button type="button" className="ptb-btn" data-ptb-action="select-subject">Select subject</button>
                <span className="ptb-sep"></span>
                <button type="button" className="ptb-btn" data-ptb-action="looks">Looks</button>
                <button type="button" className="ptb-btn" data-ptb-action="crop">Crop</button>
                <button type="button" className="ptb-btn" data-ptb-action="transform">Transform</button>
            </div>
            <div className="stage-banner hidden" id="stage-banner" role="status" aria-live="polite"></div>
            <div className="remote-cursors" id="remote-cursors" aria-hidden="true"></div>
            <div id="text-editor" contentEditable="plaintext-only" suppressContentEditableWarning className="text-editor hidden" role="textbox" aria-multiline="true" spellCheck="false"></div>
            <div className="canvas-footer hidden" aria-hidden="true">
                <span className="canvas-hint" id="canvas-hint"></span>
                <span className="performance" id="performance"></span>
            </div>
            <div className="floating-toolbar" id="toolbar" role="toolbar" aria-label="Design tools">
                {TOOL_GROUPS.map(g => (
                    <div key={g.id} className="tool-group" data-tool-group={g.id}>
                        <button className={'tool' + (g.items[0][0] === 'select' ? ' active' : '')} data-tool={g.items[0][0]} data-group-main={g.id} title={g.items[0][1]} aria-label={g.items[0][2]} data-icon={g.items[0][3]}></button>
                        <button className="tool-caret" type="button" data-group-toggle={g.id} title={`More ${g.id} tools`} aria-label={`More ${g.id} tools`} data-icon="chevronDown"></button>
                        <div className="tool-flyout hidden" data-group-menu={g.id} role="menu">
                            {g.items.map(item => (
                                <button key={item[0]} className="tool-flyout-item" type="button" role="menuitem" data-tool={item[0]} data-group-pick={g.id} title={item[1]} aria-label={item[2]}>
                                    <span className="tool-flyout-ico" data-icon={item[3]}></span>
                                    <span>{item[1]}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
                {SINGLE_TOOLS.map(t => (
                    <button key={t[0]} className="tool" data-tool={t[0]} data-design-tool="" title={t[1]} aria-label={t[2]} data-icon={t[3]}></button>
                ))}
                {PHOTO_TOOLS.map(t => (
                    <button key={t[0]} className="tool hidden" data-tool={t[0]} data-photo-tool="" title={t[1]} aria-label={t[2]} data-icon={t[3]}></button>
                ))}
                <button className="tool" id="insert-image" data-design-only="" title="Place image (⇧⌘K)" aria-label="Place image" data-icon="image"></button>
                <button className="tool" id="asset-picker-button" data-design-only="" title="Code / Components (⇧I)" aria-label="Code / Embed" data-icon="code"></button>
                <button className="tool" data-tool="comment" data-design-only="" title="Comment (C)" aria-label="Comment" data-icon="comment"></button>
                <div className="bd-fgbg hidden" data-photo-tool="" role="button" tabIndex={0} title="Foreground / Background color" aria-label="Swap foreground and background color"><span data-at="fg"></span><span data-at="bg"></span></div>
                <button className="tool" id="command-button" title="Commands (⌘K)" aria-label="Command palette" data-icon="command"></button>
                <div className="toolbar-divider"></div>
                <div className="mode-switcher" role="radiogroup" aria-label="Editor mode">
                    <button className="mode-btn" data-studio-mode="vector" role="radio" aria-checked="false" title="Vector mode (Alt+Shift+1)" aria-label="Vector mode" data-icon="spline"></button>
                    <button className="mode-btn active" data-studio-mode="design" role="radio" aria-checked="true" title="Design mode (Alt+Shift+2)" aria-label="Design mode" data-icon="viewGrid"></button>
                    <button className="mode-btn" data-studio-mode="photo" role="radio" aria-checked="false" title="Photo mode (Alt+Shift+3)" aria-label="Photo mode" data-icon="aperture"></button>
                    <button className="mode-btn" data-studio-mode="code" role="radio" aria-checked="false" title="Code mode (Alt+Shift+4)" aria-label="Code mode" data-icon="code"></button>
                    <button className="mode-btn" data-studio-mode="develop" role="radio" aria-checked="false" title="Develop mode (Alt+Shift+5)" aria-label="Develop mode" data-icon="sliders"></button>
                </div>
            </div>
            <button className="canvas-help-btn" id="help" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">?</button>
        </section>
    );
}

export function RightPanel() {
    return (
        <aside className="right-panel" id="right-panel" aria-label="Properties inspector">
            <div className="inspector-tabs">
                <button className="active" data-inspector-tab="design">Design</button>
                <button data-inspector-tab="behavior" id="inspector-tab-behavior">Behavior</button>
                <button data-inspector-tab="prototype" id="inspector-tab-prototype">Prototype</button>
                <button className="zoom-tab-btn" id="zoom-value" title="Zoom options"><span className="zoom-pct">100%</span><span className="zoom-caret" data-icon="chevronDown"></span></button>
                <button id="zoom-out" className="hidden" aria-hidden="true" tabIndex={-1}></button>
                <button id="zoom-in" className="hidden" aria-hidden="true" tabIndex={-1}></button>
            </div>
            <div className="inspector-scroll" id="inspector"></div>
        </aside>
    );
}

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
const FILL_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/heic,image/tiff,video/mp4,video/quicktime,video/webm';

export function Overlays() {
    return (
        <>
            <div id="context-menu" className="context-menu hidden" role="menu"></div>
            <div id="toast" className="toast hidden" role="status" aria-live="polite"></div>
            <div id="modal-backdrop" className="modal-backdrop hidden"><section id="modal" className="modal" role="dialog" aria-modal="true" aria-label="Editor dialog"></section></div>
            <input type="file" id="file-input" accept=".midas,.vellum,.fig,.json,application/json" hidden />
            <input type="file" id="fill-image-input" accept={FILL_TYPES} hidden />
            <input type="file" id="image-input" accept={IMAGE_TYPES} multiple hidden />
        </>
    );
}
