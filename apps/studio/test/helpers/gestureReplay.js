// Runs the REAL geometry gestures and commands of midas.js (pointer move and up, align, distribute, flip, frame preset) over a small
// document whose layers are guarded (writeGuard.js). midas.js cannot be imported, so each function is cut out by name, as in
// studioReplay.js. Nothing here re-implements studio logic.
import fs from 'node:fs';
import * as core from '@midas/builder-core';
import { guard, raw, guardedWrites } from './writeGuard.js';

const studio = () => fs.readFileSync(new URL('../../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const FUNCTIONS = ['localMatrix', 'isAutoLayout', 'textModeOf', 'xyForTopLeft', 'setFromMatrix', 'saveOriginals', 'arcLocal', 'snapRotateDelta',
    'constrainChildren', 'normalizePath', 'pointerMove', 'pointerUp', 'dragArc', 'dragLineEnd', 'dragCreate', 'dragMove', 'dragResize', 'dragRotate',
    'alignSelection', 'distribute', 'flipSelection', 'applyFramePreset', 'setProperty', 'hugText',
    'materializeEffects', 'addEffect', 'editEffect', 'toggleEffect', 'removeEffect', 'reorderFillVars', 'moveFill', 'addFill', 'remapFillVars', 'toggleFill', 'removeFill', 'toggleCorners', 'toggleStrokeVisibility',
    'detachStopVar', 'detachFillVar', 'editFill', 'setFillType', 'syncStrokePaint',
    'setPaint', 'writePaint', 'paintPath', 'unshiftFill', 'pickerFillOf', 'fillsOfPicker', 'ensureStrokeFill', 'chooseFillImage', 'scApply', 'scSetColor', 'scBind', 'scDetach',
    'toggleStroke', 'pkAddStop', 'pkRemoveStop', 'pkRotateGradient', 'moveGradientStop', 'closeFillPicker',
    'setOfNode', 'variantProps', 'variantName', 'variantValues', 'renameVariants', 'addVariantProp', 'removeVariantProp', 'renameVariantProp', 'moveVariantValue', 'setVariantValue',
    'detachNodeTree', 'cpropsOf', 'findCprop', 'setCprop', 'holderLayers', 'boundLayers', 'bindLayer', 'setPropDefault', 'removeComponentProp', 'setInstanceProp', 'chainComponent', 'propHolderOf', 'resetSelectedOverrides',
    'node', 'enableAutoLayout', 'removeAutoLayout', 'reorderDrag', 'nestNodesInside', 'reparentNode', 'applyDrop', 'dropTargetFor', 'placeAmongChildren', 'blockOf', 'moveToLastChild', 'placeCopiesAfter',
    'groupSelection', 'ungroupSelection', 'unframeSelection', 'reorder', 'boxOf', 'union', 'setLayoutSetting', 'setLayoutMode', 'lyEach', 'insideInstance',
    'setTextMode', 'typoSelectedText', 'typoAttach', 'typoDetach', 'remeasureText', 'writeTypography', 'writeBound', 'applyVariables', 'varStore', 'varItem', 'varColl', 'nodeMode', 'varValue',
    'pickFont', 'finishText', 'writeBackCanvasText', 'isTemplateLayer', 'replaceInText', 'bindVariable', 'bindVariableOn', 'detachVariable', 'repairBoundStroke'];
const CONSTS = ['identity', 'multiply', 'inverse', 'point', 'PAINT_PROPS', 'TYPOGRAPHY_FIELDS', 'STROKE_PROPS', 'CPROP_FIELD'];

function cut(src, name) {
    const head = src.indexOf(`\nfunction ${name}(`) + 1;
    if (!head) return '';
    const line = src.slice(head, src.indexOf('\n', head));
    if (/\}\s*$/.test(line) && line.split('{').length === line.split('}').length) return line;
    return src.slice(head, src.indexOf('\n}\n', head) + 2);
}
function cutConst(src, name) {
    const head = src.indexOf(`\nconst ${name} = `) + 1, line = src.slice(head, src.indexOf('\n', head));
    return line.endsWith('{') ? src.slice(head, src.indexOf('\n};\n', head) + 3) : line;
}

/**
 * @param {object[]} nodes the layers, plain objects
 * @param {{ source?: string, guarded?: boolean }} [options] another source of midas.js, and whether writes are checked
 */
export function gestureReplay(nodes, { source = studio(), guarded = !process.env.MIDAS_UNGUARDED, variables, editor, fp = { open: false, i: 0, sel: 0, target: 'fill' } } = {}) {
    const hold = n => (guarded ? guard(n) : n);
    // The page's own list: the document hands it out guarded, so a splice of it by a command throws.
    const sheet = { id: 'p', nodes: nodes.map(hold) };
    const byId = new Map(sheet.nodes.map(n => [n.id, n]));
    const state = { pointers: new Map(), pinch: null, gesture: null, selection: new Set(), tool: 'select', camera: { x: 0, y: 0, zoom: 1 }, guides: [], marquee: null, space: false, expanded: new Set() };
    const touched = [];
    const doc = {
        ...guardedWrites,
        data: { variables: variables ?? { collections: [], items: [] }, get pages() { return [hold(sheet)]; } },
        get page() { return hold(sheet); },
        get nodes() { return hold(sheet.nodes); },
        get: id => byId.get(id),
        children: id => sheet.nodes.filter(n => (n.parentId || null) === (id || null)).map(hold),
        add(n) { const layer = hold(n); sheet.nodes.push(layer); byId.set(n.id, layer); return layer; },
        remove(ids) {
            const gone = new Set(ids.flatMap(id => [id, ...this.descendants(id).map(n => n.id)]));
            sheet.nodes = sheet.nodes.filter(n => !gone.has(n.id));
            gone.forEach(id => byId.delete(id));
        },
        descendants(id) { return this.children(id).flatMap(c => [c, ...this.descendants(c.id)]); },
        ancestors(n) { const p = n.parentId && byId.get(n.parentId); return p ? [p, ...this.ancestors(p)] : []; },
        roots: ids => ids.map(id => byId.get(id)).filter(Boolean),
        world(id) {
            const n = byId.get(id), parent = n.parentId ? this.world(n.parentId).matrix : lib.identity(), matrix = lib.multiply(parent, lib.localMatrix(n));
            const corners = [[0, 0], [n.w, 0], [n.w, n.h], [0, n.h]].map(([x, y]) => lib.point(matrix, x, y));
            const xs = corners.map(c => c.x), ys = corners.map(c => c.y);
            return { matrix, inverse: lib.inverse(matrix), box: { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } };
        },
        bounds(ids) {
            const boxes = ids.map(id => this.world(id).box), x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
            return { x, y, w: Math.max(...boxes.map(b => b.x + b.w)) - x, h: Math.max(...boxes.map(b => b.y + b.h)) - y };
        },
        touch: (n, options) => { touched.push([n?.id ?? null, options ?? null]); if (n) guardedWrites.set(n, 'version', (n.version || 0) + 1); },
        scene: () => [],
        refresh() {}
    };
    const history = { pending: null, begin(label) { this.pending ??= { label }; }, cancel() { this.pending = null; }, commit() { this.pending = null; return false; } };
    let serial = 0;
    const stubs = {
        doc, state, history, options: {}, FP: fp, recordNaturalSizes() {}, strokeClosed: core.strokeClosed, gradientColorAt: core.gradientColorAt, gradientSetStop: core.gradientSetStop, gradientAddStop: core.gradientAddStop, gradientRemoveStop: core.gradientRemoveStop, gradientHandlePoints: core.gradientHandlePoints, moveStopKeys: core.moveStopKeys, shiftStopKeys: core.shiftStopKeys, overlay: { style: {} }, constraintSizes: new WeakMap(),
        changed() {}, refreshUI() {}, renderInspector() {}, renderLayers() {}, renderFillPicker() {}, invalidate() {}, setTool() {}, applyGuideHost() {}, pageGuides: () => [], toast() {},
        smartSnap: (dx, dy) => ({ dx, dy }), findDropTarget: () => null, insideNodeBox: () => false, altDuplicate: () => [],
        transaction: (label, fn) => fn(), refusedManaged: () => false, selectedRoots: () => doc.roots([...state.selection]), selected: () => doc.roots([...state.selection]),
        eventPoint: e => ({ x: e.clientX, y: e.clientY }), screenToWorld: (x, y) => ({ x, y }), select: ids => { state.selection = new Set(ids); },
        layoutText: n => ({ height: n.fontSize * n.lineHeight, lines: n.text ? [n.text] : [] }), clamp: core.clamp, sizingOf: core.sizingOf, arcParams: core.arcParams,
        normalizeVectorGeometry: (n, sx, sy) => core.normalizeVectorGeometry(raw(n), sx, sy), pathContours: core.pathContours, structuredClone: v => structuredClone(raw(v)),
        findPreset: key => ({ name: key, w: 390, h: 844 }), FRAME_PRESETS: [],
        hasRadii: core.hasRadii, colSpanPatch: v => v, clampMM: (n, dim, v) => Math.min(Math.max(v, n[dim === 'w' ? 'minW' : 'minH'] ?? -Infinity), n[dim === 'w' ? 'maxW' : 'maxH'] ?? Infinity),
        moveFillKeys: core.moveFillKeys, remapFillKeys: core.remapFillKeys, activeNode: () => doc.get([...state.selection][0]), noteNaturalSize: () => false, gradientStops: core.gradientStops, stopBindingKey: core.stopBindingKey, BLEND_MODES: core.BLEND_MODES, document: { getElementById: () => ({ click() {}, remove() {} }) },
        $: () => editor, componentById: () => null, varTargets: () => doc.roots([...state.selection]), renderer: {}, saveSoon() {}, closeFontPicker() {}, gfInfo: () => null, gfNearestWeight: w => w, gfLoadFace: async () => false, gfScanSoon() {}, gfRefresh() {},
        WEIGHT_NUMBER: core.WEIGHT_NUMBER, parseStopKey: core.parseStopKey, isGradientFill: core.isGradientFill, fillParamType: core.fillParamType, withTopColor: core.withTopColor, topFillOf: core.topFillOf, getFills: core.getFills, fixBoundAxes: core.fixBoundAxes, setStrokeWeight: core.setStrokeWeight, restoreStrokePaint: core.restoreStrokePaint, typographyOf: core.typographyOf, variableValue: core.variableValue, attachedVars: core.attachedVars, detachedVars: core.detachedVars, nodeFieldsOf: core.nodeFieldsOf, detachBehavior: core.detachBehavior, setVariants: set => doc.children(set.id).filter(x => x.component), allNodes: () => sheet.nodes.map(hold), pageTree: (page, id) => doc.descendants(id), pageOfNode: () => doc.page, parentSetOf: n => (n?.parentId && byId.get(n.parentId)?.componentSet ? byId.get(n.parentId) : null), componentIndex: () => new Map(sheet.nodes.map(n => [n.id, hold(n)])), literalTargetsOf: () => ({ target: {} }), fxDefaults: type => ({ type, visible: true, radius: 4 }), getEffects: () => [], clamp: (v, a, b) => Math.min(b, Math.max(a, v)), hex6: v => v, closeFillPicker() {}, closeFxWindow() {}, renderInspector() {}, cornersOpen: new Set(), RECT_LIKE: ['rect', 'frame'], pictureTarget: () => null,
        invalidate() {}, renderLayoutSettings() {}, paintOf: core.paintOf, uid: () => `new-${(serial += 1)}`,
        bindType: prop => (['w', 'h', 'fontSize', 'fontWeight', 'letterSpacing', 'rTL', 'padH', 'stroke'].includes(prop) || prop.startsWith('fills.') || prop === 'typography'), BEHAVIOR_TEMPLATES: core.TEMPLATES,
        setPaint() {}, setStrokeSide() {}, applyLayout() {}, measureCanvas: { getContext: () => ({ measureText: t => ({ width: t.length * 6 }) }) }, fontSpec: () => ''
    };
    const functions = FUNCTIONS.map(name => [name, cut(source, name)]).filter(([, text]) => text);
    const body = `${CONSTS.map(n => cutConst(source, n)).join('\n')}\n${functions.map(([, text]) => text).join('\n')}\nreturn { ${[...CONSTS, ...functions.map(([n]) => n)].join(', ')} };`;
    const lib = new Function(...Object.keys(stubs), body)(...Object.values(stubs));
    return { ...lib, fp, doc, state, history, touched, nodes, byId, order: () => sheet.nodes.map(n => n.id) };
}
