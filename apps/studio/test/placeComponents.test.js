// Every component of a Design System can be used: placed from its own page, put into a slot, duplicated, and synced twice, with the real studio functions.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@midas/builder-core';
import { generatedDesignSystem } from './helpers/studioReplay.js';

test('every component is placed, put into a slot, duplicated and synced without a behaviour problem', () => {
    const r = generatedDesignSystem({ place: true });
    const { doc } = r;
    const all = () => doc.data.pages.flatMap(p => p.nodes);
    const masters = all().filter(n => n.component && n.behavior?.templateId);
    const masterOf = id => masters.find(m => m.behavior.templateId === id);
    const failures = [];
    const show = id => { doc.set(doc.data, 'pageId', id); doc.refresh(); };
    const place = (masterId, parent) => {
        let root;
        r.instantiate(masterId, null, parent, { keepSelection: true, onCreated: n => (root = n) });
        return root;
    };
    const pristine = structuredClone(doc.data.pages);
    for (const [index, master] of masters.entries()) {
        const templateId = master.behavior.templateId;
        for (const how of ['page', 'slot']) {
            const id = `t${index}-${how}`;
            doc.addPage({ id, name: id, nodes: [], parentId: null });
            show(id);
            const step = [templateId, how];
            const check = (stage, root, size) => {
                const problem = core.behaviorProblem(doc.data);
                const now = doc.descendants(root.id).length;
                if (problem) failures.push([...step, stage, problem.name, problem.problem]);
                else if (size !== undefined && now !== size) failures.push([...step, stage, `${size} layers became ${now}`]);
                return !problem;
            };
            try {
                let parent = null;
                if (how === 'slot') {
                    const content = place(masterOf('antd-content').id, null);
                    parent = doc.descendants(content.id).find(n => n.propBind?.slot !== undefined);
                }
                const root = place(master.id, parent);
                r.syncComponents(true); doc.refresh();
                const size = doc.descendants(root.id).length;
                if (!check('placed', root)) continue;
                r.syncComponents(true); doc.refresh();
                if (!check('synced', root, size)) continue;
                const [copy] = r.cloneNodes([root], 20, false, []);
                r.syncComponents(true); doc.refresh();
                check('duplicated', doc.get(copy.id ?? copy), size);
            } catch (error) {
                failures.push([...step, 'threw', error.message]);
            } finally {
                doc.data.pages.splice(doc.data.pages.findIndex(p => p.id === id), 1);
                show(pristine[0].id);
            }
        }
    }
    assert.deepEqual(failures, []);
});

test('every content slot of a placed component takes each template it accepts', () => {
    const r = generatedDesignSystem({ place: true });
    const { doc } = r;
    const all = () => doc.data.pages.flatMap(p => p.nodes);
    const masters = all().filter(n => n.component && n.behavior?.templateId);
    const masterOf = id => masters.find(m => m.behavior.templateId === id);
    const home = doc.data.pageId;
    const failures = [];
    for (const [index, master] of masters.entries()) {
        const templateId = master.behavior.templateId;
        for (const slot of core.TEMPLATES.get(templateId).slots ?? []) {
            for (const accepted of slot.accepts ?? []) {
                const id = `s${index}-${slot.id}-${accepted}`;
                doc.addPage({ id, name: id, nodes: [], parentId: null });
                doc.set(doc.data, 'pageId', id); doc.refresh();
                try {
                    let root;
                    r.instantiate(master.id, null, null, { keepSelection: true, onCreated: n => (root = n) });
                    r.syncComponents(true); doc.refresh();
                    const layer = doc.descendants(root.id).find(n => n.propBind?.slot === slot.id);
                    if (!layer || !masterOf(accepted)) continue;
                    r.instantiate(masterOf(accepted).id, null, layer, { keepSelection: true });
                    r.syncComponents(true); doc.refresh();
                    const problem = core.behaviorProblem(doc.data);
                    if (problem) failures.push([templateId, slot.id, accepted, problem.name, problem.problem]);
                } catch (error) {
                    failures.push([templateId, slot.id, accepted, 'threw', error.message]);
                } finally {
                    doc.data.pages.splice(doc.data.pages.findIndex(p => p.id === id), 1);
                    doc.set(doc.data, 'pageId', home); doc.refresh();
                }
            }
        }
    }
    assert.deepEqual(failures, []);
});

test("a user's own component that holds library components is placed with the same layers", () => {
    const r = generatedDesignSystem({ place: true });
    const { doc } = r;
    const masters = doc.data.pages.flatMap(p => p.nodes).filter(n => n.component && n.behavior?.templateId);
    const home = doc.data.pageId;
    const failures = [];
    for (const [index, master] of masters.entries()) {
        const id = `u${index}`, mine = `mine${index}`;
        doc.addPage({ id, name: id, nodes: [], parentId: null });
        doc.set(doc.data, 'pageId', id); doc.refresh();
        try {
            doc.add({ id: mine, name: 'Mine', type: 'frame', component: true, x: 0, y: 0, w: 400, h: 400, fills: [], visible: true, layout: 'vertical' });
            r.instantiate(master.id, null, doc.get(mine), { keepSelection: true });
            r.syncComponents(true); doc.refresh();
            const inside = doc.descendants(mine).map(n => n.name).join();
            let root;
            r.instantiate(mine, null, null, { keepSelection: true, onCreated: n => (root = n) });
            r.syncComponents(true); doc.refresh();
            r.syncComponents(true); doc.refresh();
            const problem = core.behaviorProblem(doc.data);
            const placed = doc.descendants(root.id).map(n => n.name).join();
            if (problem) failures.push([master.behavior.templateId, problem.name, problem.problem]);
            else if (placed !== inside) failures.push([master.behavior.templateId, `${inside.split(',').length} layers became ${placed.split(',').length}`]);
        } catch (error) {
            failures.push([master.behavior.templateId, 'threw', error.message]);
        } finally {
            doc.data.pages.splice(doc.data.pages.findIndex(p => p.id === id), 1);
            doc.set(doc.data, 'pageId', home); doc.refresh();
        }
    }
    assert.deepEqual(failures, []);
});

test("swapping a slot's icon from the Design tab changes that slot, on every component", () => {
    const r = generatedDesignSystem({ place: true });
    const { doc } = r;
    const all = () => doc.data.pages.flatMap(p => p.nodes);
    const masters = all().filter(n => n.component && n.behavior?.templateId);
    // An icon that is no role's glyph of a status: a status glyph picked by hand follows the status (applyTypeGlyph).
    const other = all().find(n => n.component && n.name === 'Icon/star');
    const home = doc.data.pageId;
    const failures = [];
    for (const [index, master] of masters.entries()) {
        const id = `i${index}`;
        doc.addPage({ id, name: id, nodes: [], parentId: null });
        doc.set(doc.data, 'pageId', id); doc.refresh();
        let root;
        r.instantiate(master.id, null, null, { keepSelection: true, onCreated: n => (root = n) });
        r.syncComponents(true); doc.refresh();
        for (const slot of doc.descendants(root.id).filter(n => n.behavior && 'slot' in n.behavior && !n.propBind)) {
            const icon = doc.get(slot.id) && doc.children(slot.id).find(c => c.isInstance);
            if (!icon) continue;
            try {
                r.swapInstanceTo(icon, other.id);
                r.syncComponents(true); doc.refresh();
                const shown = doc.get(slot.id) && doc.children(slot.id).find(c => c.isInstance)?.sourceId;
                const problem = core.behaviorProblem(doc.data);
                if (problem) failures.push([master.behavior.templateId, slot.behavior.slot, problem.problem]);
                else if (shown !== undefined && shown !== other.id) failures.push([master.behavior.templateId, slot.behavior.slot, 'not swapped']);
            } catch (error) {
                failures.push([master.behavior.templateId, slot.behavior.slot, 'threw', error.message]);
            }
        }
        doc.data.pages.splice(doc.data.pages.findIndex(p => p.id === id), 1);
        doc.set(doc.data, 'pageId', home); doc.refresh();
    }
    assert.deepEqual(failures, []);
});
