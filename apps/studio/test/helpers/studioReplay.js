// Runs the REAL studio functions of the Generate Design System path (buildDesignSystemPage and everything it calls in midas.js) over a small fake document.
// midas.js cannot be imported (it needs a browser at load), so each function it needs is cut out of its source by name and compiled here; the names the
// functions use that are not cut out (the document, the toast, the DOM) are the stubs below. A name that is neither is a ReferenceError, so a test can never
// pass over a function it did not run. Nothing here re-implements studio logic.
import fs from 'node:fs';
import * as core from '@midas/builder-core';
import { documentWrites } from '../../src/engine/documentWrites.js';
import { guard, raw, guardedWrites } from './writeGuard.js';

// midas.js is CRLF on disk; the slicer below matches LF-only boundaries.
const src = fs.readFileSync(new URL('../../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/** The source of a top-level function declaration of midas.js, cut at its closing brace on a line of its own (or the one-line form). */
function sliceFunction(name) {
    const head = src.indexOf(`\nfunction ${name}(`) >= 0 ? src.indexOf(`\nfunction ${name}(`) + 1 : src.indexOf(`function ${name}(`);
    if (head < 0) throw new Error(`midas.js has no function ${name}`);
    const lineEnd = src.indexOf('\n', head);
    const firstLine = src.slice(head, lineEnd);
    if (/\}\s*$/.test(firstLine) && (firstLine.match(/\{/g) || []).length === (firstLine.match(/\}/g) || []).length) return firstLine;
    return src.slice(head, src.indexOf('\n}\n', head) + 2);
}

/**
 * A document with the parts of DocumentModel the path uses, with its indexes kept the way the real one keeps them: a lookup map and a children list per parent
 * that `add` extends and `refresh` rebuilds from the page, so a read that needs a refresh it did not get sees the stale answer, as in the editor.
 */
const RAW = Symbol('raw');
/** A copy without the guards: the editor's layers have none, so `structuredClone` (builder-core's too) must take them. */
const unguarded = value => {
    const object = raw(value);
    if (Array.isArray(object)) return object.map(unguarded);
    if (!object || Object.getPrototypeOf(object) !== Object.prototype) return object;
    return Object.fromEntries(Object.entries(object).map(([key, member]) => [key, unguarded(member)]));
};
const clone = globalThis.structuredClone;
globalThis.structuredClone = (value, options) => clone(unguarded(value), options);

export class FakeDoc {
    static {
        Object.assign(this.prototype, documentWrites);
        // The layers and the page lists are guarded (writeGuard.js): a write that does not go through the document throws. The
        // lists hold the plain objects, so the order commands are given those.
        const { set, unset, assign, override, mutate, mutateAll } = guardedWrites;
        Object.assign(this.prototype, {
            unset, assign, override, mutate, mutateAll,
            set(target, path, value) { set(target[RAW] ?? target, path, value); },
            addPage(page, at) { documentWrites.addPage.call({ data: this._data }, raw(page), at); },
            removePage(page) { documentWrites.removePage.call({ data: this._data }, raw(page)); },
            arrangePages(pages) { documentWrites.arrangePages.call({ data: this._data }, pages.map(raw)); },
            reorder(layer, index, page = this.page) { documentWrites.reorder(raw(layer), index, raw(page)); },
            place(layers, at, page = this.page) { documentWrites.place(layers.map(raw), at, raw(page)); },
            arrange(places, layers, page = this.page) { documentWrites.arrange(places, layers.map(raw), raw(page)); },
            append(layer, page = this.page) { documentWrites.append(raw(layer), raw(page)); },
            discard(ids, page = this.page) { documentWrites.discard(ids, raw(page)); }
        });
    }
    // No layout engine here: the bound values are not written onto the layers.
    scene() {}
    constructor({ guarded = false } = {}) {
        this.hold = guarded ? guard : n => n;
        this._data = { name: 'file', pageId: 'p1', assets: {}, variables: { collections: [], items: [] }, pages: [{ id: 'p1', name: 'Page 1', nodes: [] }] };
        this.revision = 0;
        this.structure = 0;
        this.refresh();
    }
    // The variables and assets are the document's own, not layers: they are written directly.
    get data() {
        const data = this.hold(this._data);
        return data === this._data ? data : new Proxy(data, { get: (target, key) => (key === RAW ? this._data : key === 'variables' || key === 'assets' ? this._data[key] : target[key]) });
    }
    get page() { return this.data.pages.find(p => p.id === this.data.pageId) || this.data.pages[0]; }
    get nodes() { return this.page.nodes; }
    get(id) { return this._map.get(id); }
    indexes() { return { map: this._map, byParent: this._byParent }; }
    setIndexes(ix) { this._map = ix.map; this._byParent = ix.byParent; }
    refresh({ structure = true } = {}) {
        this._map = new Map();
        this._byParent = new Map();
        for (const n of this.nodes) this.index(n);
        this.revision++;
        if (structure) this.structure++;
    }
    index(n) {
        this._map.set(n.id, n);
        const pid = n.parentId || null;
        if (!this._byParent.has(pid)) this._byParent.set(pid, []);
        this._byParent.get(pid).push(n);
    }
    add(n) {
        documentWrites.append(raw(n), raw(this.page));
        const layer = this.hold(raw(n));
        this.index(layer);
        return layer;
    }
    children(id) { return this._byParent.get(id || null) || []; }
    descendants(id) {
        const out = [], queue = [id], seen = new Set([id]);
        while (queue.length > 0) {
            for (const n of this.children(queue.shift())) if (!seen.has(n.id)) { seen.add(n.id); out.push(n); queue.push(n.id); }
        }
        return out;
    }
    remove(ids) {
        const all = new Set(ids);
        for (const id of ids) for (const n of this.descendants(id)) all.add(n.id);
        documentWrites.discard(all, raw(this.page));
        this.refresh();
    }
    touch() { this.revision++; }
    ancestors(n) {
        if (!n) return [];
        const out = [];
        let cur = this.get(n.parentId);
        while (cur) { out.push(cur); cur = this.get(cur.parentId); }
        return out;
    }
    world(id) {
        const n = this.get(id);
        if (!n) return null;
        return { node: n, matrix: [1, 0, 0, 1, n.x || 0, n.y || 0], opacity: 1, box: { x: n.x || 0, y: n.y || 0, w: n.w || 0, h: n.h || 0 } };
    }
    roots(ids) { const set = new Set(ids); return ids.map(id => this.get(id)).filter(n => n && !this.ancestors(n).some(p => set.has(p.id))); }
    bounds(ids) {
        const boxes = (ids ?? []).map(id => this.world(id)).filter(Boolean).map(s => s.box);
        if (!boxes.length) return null;
        const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
        return { x, y, w: Math.max(...boxes.map(b => b.x + b.w)) - x, h: Math.max(...boxes.map(b => b.y + b.h)) - y };
    }
    scene() { return this.nodes.map(n => ({ node: n, matrix: [1, 0, 0, 1, n.x || 0, n.y || 0], opacity: 1, boolChild: false, clips: [] })); }
}

/** The functions of midas.js the replay runs, in no particular order (function declarations hoist). */
const FUNCTIONS = [
    'runDesignSystem', 'designSystemRoot', 'moveSections', 'designSystemSections', 'gatherSections', 'spreadSections', 'designSystemNodes', 'bySiblings', 'buildDesignSystemPage', 'sectionFor', 'nodeFromSpec', 'fixMaster', 'placeDemoInstance', 'placeExamples', 'applyTemplateNodes', 'bindTokens', 'writePlan', 'pageMasterLayers', 'bindMasterTokens', 'applyAutoFixPlan',
    'syncInstance', 'syncParts', 'anatomyPlanOf', 'managedLayersOf', 'containerOf', 'managedTextLayersOf', 'managedTemplateOf', 'placeAmongChildren', 'depthFirstOf',
    'applyStateBindings', 'stateBindingsOf', 'applyVariantStroke', 'copyPairsOf', 'masterDescendantsOf', 'instanceLabelOf', 'applyManagedTextBindings', 'literalTargetsOf', 'applyLiteralFields', 'placePinned', 'instanceModesOf', 'partLayersOf', 'groupLayersOf',
    'textSlotLayersOf', 'applyIconSlotBindings', 'setIconVars', 'iconVariableId', 'iconOfSlot', 'setSlotIcon', 'placeIconInSlot', 'defaultIconId', 'roleIconIds', 'setInstanceValueTo', 'exclusiveScopeOf', 'ancestorInstancesOf', 'syncSelectedWithin', 'syncBoxItemSizing', 'syncShownBy', 'syncMaxBy', 'syncSliderMarks', 'syncSegments', 'instanceModeNamesOf', 'applyTypeGlyph', 'onPage', 'componentById',
    'instancesOf', 'pageOfNode', 'varStore', 'varColl', 'isAutoLayout', 'repairBoundStroke', 'rootSpec', 'designSystemSummary', 'remeasureText',
    // What a commit runs after an edit: the component sync (changed({ commit: true }) -> syncComponents).
    'rolledBackForBehavior', 'syncComponents', 'detachOrphans', 'syncInstanceStructure', 'syncPropagated', 'propagateModes', 'syncComposed', 'syncSlotThemes', 'syncRowSpans', 'syncColumnSpans', 'cpropOf', 'seedSlotPreferred', 'labelIdsOfComponents', 'ownedVarsOf', 'ownedFieldsOf', 'ownedTemplateOf', 'propControlled', 'hiddenByState', 'iconLayerOf',
    'pageTree', 'instanceTree', 'constrainInstanceLayers', 'nodeMode', 'varValue', 'varItem', 'cpropById',
    'seedSlot', 'seedBoxes', 'syncSeparators', 'syncStatuses', 'syncChoices', 'writeChoiceList', 'syncSorted', 'syncShare', 'syncCalendar', 'syncChart', 'applyRatioWidths', 'matchColumns', 'syncCount', 'syncBetween', 'syncSelected', 'inManyBox', 'syncMirror', 'syncChips', 'stateHiddenTextsOf', 'syncMirrorOwner', 'boxLayerKeyOf', 'makeSeparator', 'ellipsisLayer', 'applyManagedTextBindings', 'managedTextLayersOf', 'templateMasterOf', 'templateOfInstance', 'slotLayerOf', 'writeBound', 'pictureTarget', 'fillsOfPicker', 'chooseFillImage', 'paintPath', 'noteNaturalSize', 'recordNaturalSizes',
    'bindType', 'exportSVG', 'needsRasterFill', 'isRichGradient', 'getEffects',
];

/**
 * Compiles the functions against a fresh fake document. Returns the document, the toasts and every function by name.
 * @param {Record<string, unknown>} [extra] more stubs, by name
 */
export function studioReplay(extra = {}, { guarded = false, place = false } = {}) {
    const doc = new FakeDoc({ guarded });
    const toasts = [];
    const stubs = {
        chipSyncs: new Set(), ...core, e: core.escapeAttr, f: core.svgNumber, doc, uid: (() => { let n = 0; return () => `u${++n}`; })(), toast: message => toasts.push(String(message)),
        BEHAVIOR_TEMPLATES: core.TEMPLATES,
        planDesignSystemPage: templates => core.planDesignSystem({ templates, nodes: doc.data.pages.filter(p => p.id === doc.data.pageId || p.parentId === doc.data.pageId).flatMap(p => p.nodes) }), naturalSizeCache: new Map(), invalidate: () => {}, DESIGN_SYSTEM_PAGE: core.DESIGN_SYSTEM_PAGE, lazyPages: new Map(),
        paintOf: color => [{ type: 'solid', color, opacity: 1, visible: true }],
        // A copy of a master placed in a box (syncSeparators' Divider). The replay keeps its place and its source, and is not marked an instance: the
        // backstop checks an instance's managed layers, which this copy does not make (the studio's instantiate does).
        // The Divider's Size follow (its variable modes) is not part of the replay's place and count: a no-op here.
        setFollowedModes: () => {},
        // A propagated mode (a Calendar's header Selects take a Size a step under its own) is not part of the place and count either.
        writeVarMode: () => {},
        instantiate: (masterId, _at, parent) => doc.add({ id: `i-${Math.random().toString(36).slice(2)}`, name: 'Divider', type: 'frame', sourceId: masterId, parentId: parent.id, w: 100, h: 1, visible: true, fills: [], layoutSizingH: 'hug', layoutSizingV: 'hug' }),
        node: (type, props) => ({ id: `n-${Math.random().toString(36).slice(2)}`, name: type, type, x: 0, y: 0, w: 160, h: 100, rotation: 0, fills: [{ type: 'solid', color: '#0058CA', opacity: 1, visible: true }], stroke: '#000000', strokeWidth: 0, radius: 0, opacity: 1, visible: true, locked: false, clip: false, version: 0, ...props }),
        hugText: () => {}, applyAllLayouts: () => {}, layoutText: () => ({ height: 0 }), ensureGlobalIndexes: () => {},
        // The document-wide indexes midas.js keeps (components, instances, pages, children), read live from the pages.
        _compMap: { get: id => doc.data.pages.flatMap(p => p.nodes).find(n => n.id === id && n.component) },
        _instMap: { get: id => doc.data.pages.flatMap(p => p.nodes).filter(n => n.isInstance && n.sourceId === id) },
        _pageMap: { get: id => doc.data.pages.find(p => p.nodes.some(n => n.id === id)) },
        nodeIndex: () => new Map(doc.data.pages.flatMap(p => p.nodes).map(n => [n.id, n])), allNodes: () => doc.data.pages.flatMap(p => p.nodes),
        _kidsMap: { get: id => doc.data.pages.flatMap(p => p.nodes).filter(n => n.parentId === id) },
        FP: { open: false, target: 'fill' }, DESIGN_SYSTEM_LABEL: 'Generate Design System', transaction: (label, fn) => fn(), transactionDepth: 0, failedPages: new Set(), refreshUI: () => {}, history: { cancelled: 0, cancel() { this.cancelled++; } }, ...extra,
    };
    // `place`: the real placement functions instead of the Divider stub, with the editor state they read.
    const functions = place ? [...FUNCTIONS, 'instantiate', 'cloneNodes', 'duplicateName', 'nextLayerName', 'newLayerName', 'parentSetOf', 'spreadSections', 'writeVarMode', 'subtreeOf', 'swapInstanceTo', 'managedOwnerOf'] : FUNCTIONS;
    if (place) {
        delete stubs.instantiate;
        delete stubs.writeVarMode;
        Object.assign(stubs, { state: { selection: new Set(), expanded: new Set(), camera: { x: 0, y: 0, z: 1 } }, screenToWorld: () => ({ x: 0, y: 0 }), area: { clientWidth: 1000, clientHeight: 800 }, select: () => {}, freshInstanceIds: new Set(), pageGuides: () => [], clonedGuides: () => [], point: (m, x, y) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] }), subtreeFrom: (ix, id) => { const layers = doc.data.pages.flatMap(p => p.nodes), out = layers.filter(n => n.id === id); for (let i = 0; i < out.length; i++) out.push(...layers.filter(n => n.parentId === out[i].id)); return out; }, _nodeMap: { get: id => doc.data.pages.flatMap(p => p.nodes).find(n => n.id === id) }, planCopiedInteractions: core.planCopiedInteractions, ...extra });
    }
    const body = `with (S) {\n${functions.filter(name => !(name in stubs)).map(sliceFunction).join('\n')}\nreturn { ${functions.filter(name => !(name in stubs)).join(', ')} };\n}`;
    const scope = new Proxy(stubs, { has: (target, key) => typeof key === 'string' && key in target, get: (target, key) => (key === Symbol.unscopables ? undefined : target[key]) });
    const fns = new Function('S', body)(scope);
    return { doc, toasts, stubs, ...fns };
}

/** The run as runDesignSystem makes it, on a new Design System page of a plain file, then the page is shown (switchPage). */
export function generatedDesignSystem(options) {
    const replay = studioReplay({}, options);
    const { doc } = replay;
    const page = { id: 'ds', name: core.DESIGN_SYSTEM_PAGE, nodes: [], parentId: null };
    doc.addPage(page);
    const counts = { variables: 0, icons: 0, iconsPresent: 0, created: 0, present: 0, problems: 0 };
    counts.variables += core.applyBasePlan(replay.varStore(), core.planFromSnapshot(core.BASE_SNAPSHOT), replay.stubs.uid).items;
    replay.onPage(page.id, () => replay.buildDesignSystemPage(counts));
    // As runDesignSystem: each section on its component's own page.
    if (options?.place) replay.spreadSections(page);
    doc.set(doc.data, 'pageId', page.id);
    doc.refresh();
    return { ...replay, page, counts };
}
