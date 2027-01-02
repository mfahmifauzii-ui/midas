// Drag-to-resize handles for left & right panels matching Bleed's exact bounds:
// min: 240px, max: 500px, stage min: 480px. Double-click resets to 240px.

const MIN_W = 240;
const MAX_W = 500;
const STAGE_MIN = 480;
const RAIL_W = 56;

function clampWidth(w, otherW) {
    const availMax = Math.max(MIN_W, Math.min(MAX_W, window.innerWidth - RAIL_W - otherW - STAGE_MIN));
    return Math.round(Math.max(MIN_W, Math.min(availMax, w)));
}

function readWidth(key) {
    try {
        const v = Number(localStorage.getItem(key));
        return Number.isFinite(v) && v >= MIN_W ? v : MIN_W;
    } catch {
        return MIN_W;
    }
}

function writeWidth(key, v) {
    try { localStorage.setItem(key, String(v)); } catch { }
}

function setVars(side, w) {
    const root = document.documentElement.style;
    if (side === 'left') {
        root.setProperty('--bd-left-w', `${w}px`);
        root.setProperty('--left', `${w}px`);
    } else {
        root.setProperty('--bd-right-w', `${w}px`);
        root.setProperty('--right', `${w}px`);
    }
}

export function mountPanelResizers(onResize) {
    const leftPanel = document.getElementById('left-panel');
    const rightPanel = document.getElementById('right-panel');
    if (!leftPanel || !rightPanel) return;
    if (document.querySelector('.panel-resizer')) return;

    let leftW = clampWidth(readWidth('midas:left-w'), MIN_W);
    let rightW = clampWidth(readWidth('midas:right-w'), leftW);
    setVars('left', leftW);
    setVars('right', rightW);

    const mount = (panel, side) => {
        const h = document.createElement('div');
        h.className = `panel-resizer panel-resizer-${side}`;
        h.setAttribute('role', 'separator');
        h.setAttribute('aria-orientation', 'vertical');
        h.setAttribute('aria-label', side === 'left' ? 'Resize left panel' : 'Resize right panel');
        h.title = 'Drag to resize (double-click to reset)';
        panel.appendChild(h);

        h.addEventListener('dblclick', () => {
            if (side === 'left') {
                leftW = MIN_W;
                setVars('left', leftW);
                writeWidth('midas:left-w', leftW);
            } else {
                rightW = MIN_W;
                setVars('right', rightW);
                writeWidth('midas:right-w', rightW);
            }
            onResize?.();
        });

        h.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            e.preventDefault();
            h.setPointerCapture(e.pointerId);
            h.dataset.dragging = 'true';
            const startX = e.clientX;
            const startW = side === 'left' ? leftW : rightW;
            const otherW = side === 'left' ? rightW : leftW;

            const onMove = ev => {
                const dx = ev.clientX - startX;
                const next = clampWidth(side === 'left' ? startW + dx : startW - dx, otherW);
                if (side === 'left') {
                    leftW = next;
                    setVars('left', leftW);
                } else {
                    rightW = next;
                    setVars('right', rightW);
                }
                onResize?.();
            };

            const onUp = () => {
                h.dataset.dragging = 'false';
                h.removeEventListener('pointermove', onMove);
                h.removeEventListener('pointerup', onUp);
                h.removeEventListener('pointercancel', onUp);
                writeWidth(side === 'left' ? 'midas:left-w' : 'midas:right-w', side === 'left' ? leftW : rightW);
            };

            h.addEventListener('pointermove', onMove);
            h.addEventListener('pointerup', onUp);
            h.addEventListener('pointercancel', onUp);
        });
    };

    mount(leftPanel, 'left');
    mount(rightPanel, 'right');

    window.addEventListener('resize', () => {
        leftW = clampWidth(leftW, rightW);
        rightW = clampWidth(rightW, leftW);
        setVars('left', leftW);
        setVars('right', rightW);
    });
}
