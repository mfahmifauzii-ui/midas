// Tooltip, Popover and Drawer (Modula batch 1, P1): valid schemas, the structure each one starts with, and the popup / dismiss wiring they reuse from the Dropdown Menu and the Dialog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupBoxOf, popupAttrsOf } from '../src/behavior-engine/display.js';
import { hoverPopup, placePopup, clampShift } from '../src/prototype/popup.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const [tooltip, popover, drawer] = ['antd-tooltip', 'antd-popover', 'antd-drawer'].map(id => TEMPLATES.get(id));
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);

test('every schema is valid and has the five Size steps', () => {
    for (const t of [tooltip, popover, drawer]) {
        assert.deepEqual(validateTemplateSchema(t), [], t.id);
        assert.deepEqual(t.props.size.modes, ['xs', 'sm', 'md', 'lg', 'xl'], t.id);
    }
});

test('the Tooltip has its text always and the leading icon only while its prop is on', () => {
    assert.ok(layers(tooltip, { hasLeading: false }).includes('label'));
    assert.ok(!layers(tooltip, { hasLeading: false }).includes('leading'));
    assert.ok(layers(tooltip, { hasLeading: true }).includes('leading'));
    assert.deepEqual(templateDependencies(tooltip, [...TEMPLATES.values()]), ['button']);
});

test('the Popover opens its panel from the trigger and depends on the Button', () => {
    assert.deepEqual(popover.press, [{ slot: 'trigger', toggleState: 'open' }]);
    assert.equal(popupBoxOf(popover, popover.popups[0]), 'panelBox');
    assert.deepEqual(templateDependencies(popover, [...TEMPLATES.values()]).sort(), ['button', 'icon-button']);
    const jsx = (() => {
        const model = modelFor(popover);
        const out = generateComponent(popover, model.binding, model.variables, 'Popover', model.frame, id => model.created.filter(n => n.parentId === id));
        assert.deepEqual(out.problems, []);
        return out.files['Popover.tsx'] ?? out.files['Popover.tsx'];
    })();
    assert.match(jsx, /const open = openProp \?\? openLocal;/);
});

test('the Drawer is 400 wide, closes on its close icon and on Escape, and slides in from the right', () => {
    assert.equal(drawer.rootWidth, 400);
    assert.deepEqual(drawer.press, [{ slot: 'closer', dismiss: true }]);
    assert.deepEqual(drawer.dismissKey, { key: 'Escape', prop: 'closeOnEsc' });
    assert.equal(drawer.motion.enter.from.transform, 'translateX(100%)');
    const off = layers(drawer, { closable: false, footer: false });
    for (const gone of ['closer', 'close', 'footer', 'footerBox']) assert.ok(!off.includes(gone), gone);
    assert.deepEqual(drawer.slots.map(s => s.id), ['body', 'footerContent', 'skeleton']);
});

/** A minimal element for popup.js: attributes, a parent, and the queries hoverPopup makes. */
function el(attrs = {}, parent = null) {
    const node = {
        attrs: { ...attrs }, children: [], parentElement: parent, style: {},
        hasAttribute: n => n in node.attrs,
        getAttribute: n => (n in node.attrs ? node.attrs[n] : null),
        setAttribute: (n, v) => { node.attrs[n] = v; },
        removeAttribute: n => { delete node.attrs[n]; },
        matches: sel => sel.slice(1, -1) in node.attrs,
        closest(sel) { for (let cur = node; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur; return null; },
        contains(target) { for (let cur = target; cur; cur = cur.parentElement) if (cur === node) return true; return false; },
        querySelectorAll(sel) { const out = []; const walk = n => n.children.forEach(c => { if (c.matches(sel)) out.push(c); walk(c); }); walk(node); return out; },
        getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }),
    };
    if (parent) parent.children.push(node);
    return node;
}

test('the Tooltip opens as its trigger prop says (antd: hover by default, focus, click, right click), placed by a prop, with antd\'s arrow and pointAtCenter', () => {
    assert.deepEqual(tooltip.press, [{ slot: 'trigger', toggleState: 'open' }]);
    assert.deepEqual(tooltip.popups, [{ slot: 'bubbleBox', state: 'open', placement: 'placement', layer: 'tooltip', arrow: 'arrowSize', arrowIf: 'arrow', centerIf: 'pointAtCenter', controlled: true, triggerBy: 'trigger', delays: { enter: 'mouseEnterDelay', leave: 'mouseLeaveDelay' } }]);
    assert.equal(popupBoxOf(tooltip, tooltip.popups[0]), 'bubble');
    assert.deepEqual([tooltip.props.trigger.default, tooltip.props.arrow.default, popover.props.trigger.default, popover.props.arrow.default], ['hover', true, 'hover', true]);
    assert.deepEqual(popover.popups[0], { slot: 'body', state: 'open', placement: 'placement', layer: 'popover', arrow: 'arrowSize', arrowIf: 'arrow', centerIf: 'pointAtCenter', controlled: true, triggerBy: 'trigger', delays: { enter: 'mouseEnterDelay', leave: 'mouseLeaveDelay' } });
    assert.equal(tooltip.props.placement.default, 'top');
    assert.equal(popover.props.placement.default, 'bottom');
});

test('a hover popup opens while the pointer is inside its root, stays when it moves within, and closes when it leaves; focus does the same', () => {
    const root = el({ 'data-press-root': '' });
    const trigger = el({}, root);
    const box = el({ 'data-popup': 'data-open', 'data-popup-hover': '' }, root);
    hoverPopup(trigger, null, true);
    assert.ok(root.hasAttribute('data-open'));
    hoverPopup(trigger, box, false);
    assert.ok(root.hasAttribute('data-open'), 'moving onto the bubble keeps it');
    hoverPopup(box, el(), false);
    assert.ok(!root.hasAttribute('data-open'), 'leaving the root closes it');
    hoverPopup(trigger, null, true);
    hoverPopup(trigger, null, false);
    assert.ok(!root.hasAttribute('data-open'), 'a blur to nowhere closes it');
});

test('a popup with a placement other than auto is left to the stylesheet; auto is measured', () => {
    const win = { innerHeight: 100, innerWidth: 500 };
    const make = placement => {
        const root = el({ 'data-press-root': '', 'data-popup-placement': placement });
        root.ownerDocument = { defaultView: win };
        root.getBoundingClientRect = () => ({ top: 80, bottom: 90, left: 0, right: 50, width: 50, height: 10 });
        const box = el({ 'data-popup': 'data-open' }, root);
        box.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 40, height: 40 });
        return { root, box };
    };
    const top = make('top');
    placePopup(top.root, top.box);
    assert.equal(top.box.style.top, undefined, 'top is the stylesheet\'s: no inline position');
    const auto = make('auto');
    placePopup(auto.root, auto.box);
    assert.equal(auto.box.attrs['data-popup-side'], 'above', 'auto flips above when there is no room below');
});

test('the export writes the placement on the root and places the box by it, on the tooltip layer', () => {
    const model = modelFor(tooltip);
    const out = generateComponent(tooltip, model.binding, model.variables, 'Tooltip', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    const jsx = out.files['Tooltip.tsx'] ?? out.files['Tooltip.tsx'];
    assert.match(jsx, /data-popup-placement=\{placement\}/);
    assert.match(jsx, /onMouseEnter=\{trigger === 'hover' \? \(\) => popupAfter\(mouseEnterDelay, \(\) => setOpen\(true\)\) : undefined\}/);
    assert.match(jsx, /onBlur=/);
    const css = out.files['Tooltip.css'];
    assert.match(css, /\.antd-tooltip\[data-popup-placement="top"\] \.antd-tooltip-bubble \{ bottom: 100%; left: 50%; transform: translateX\(-50%\); margin-bottom: var\(--antd-tooltip-gap\); \}/);
    assert.match(css, /\.antd-tooltip\[data-popup-placement="bottom-right"\] \.antd-tooltip-bubble \{ top: 100%; right: 0; margin-top: var\(--antd-tooltip-gap\); \}/);
    assert.match(css, /z-index: var\(--z-tooltip\)/);
});

test('the Popover is placed by its prop on the popover layer', () => {
    const model = modelFor(popover);
    const out = generateComponent(popover, model.binding, model.variables, 'Popover', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.match(out.files['Popover.css'], /z-index: var\(--z-popover\)/);
    assert.match(out.files['Popover.css'], /\.antd-popover\[data-popup-placement="left"\] \.antd-popover-panelBox \{ right: 100%; top: 50%; transform: translateY\(-50%\); margin-right: var\(--antd-popover-gap-trigger\); \}/);
});

test('a placed popup is shifted back into the window: the shift is per axis and zero where the box fits', () => {
    assert.deepEqual(clampShift({ left: 10, right: 60, top: 10, bottom: 40 }, { width: 100, height: 100 }), { dx: 0, dy: 0 });
    assert.deepEqual(clampShift({ left: -8, right: 42, top: 10, bottom: 40 }, { width: 100, height: 100 }), { dx: 8, dy: 0 });
    assert.deepEqual(clampShift({ left: 70, right: 130, top: 80, bottom: 120 }, { width: 100, height: 100 }), { dx: -30, dy: -20 });
});

test('a placed Play popup is clamped by the CSS translate, which the centring transform does not meet', () => {
    const win = { innerHeight: 100, innerWidth: 100 };
    const root = el({ 'data-press-root': '', 'data-popup-placement': 'top' });
    root.ownerDocument = { defaultView: win };
    const box = el({ 'data-popup': 'data-open' }, root);
    box.getBoundingClientRect = () => ({ left: -10, right: 40, top: 5, bottom: 30, width: 50, height: 25 });
    placePopup(root, box);
    assert.equal(box.style.translate, '10px 0px');
});

test('the Tooltip draws an arrow of the arrow token on the side that faces the trigger, and the export clamps and flips an auto popup', () => {
    const model = modelFor(tooltip);
    const out = generateComponent(tooltip, model.binding, model.variables, 'Tooltip', model.frame, id => model.created.filter(n => n.parentId === id));
    const css = out.files['Tooltip.css'];
    assert.match(css, /\.antd-tooltip-bubble::after \{ content: ""; position: absolute; width: var\(--antd-tooltip-arrow-size\)/);
    assert.match(css, /data-popup-placement="top"\] \.antd-tooltip-bubble::after \{ top: 100%; margin-top: calc\(var\(--antd-tooltip-arrow-size\) \/ -2\); left: 50%/);
    assert.match(css, /data-popup-placement="left"\] \.antd-tooltip-bubble::after \{ left: 100%/);
    assert.match(css, /data-popup-placement="auto"\] \.antd-tooltip-bubble\[data-popup-side="above"\] \{ top: auto; bottom: 100%/);
    const jsx = out.files['Tooltip.tsx'] ?? out.files['Tooltip.tsx'];
    assert.match(jsx, /const rootRef = useRef<HTMLElement \| null>\(null\)/);
    assert.match(jsx, /placed\.style\.translate = dx/);
    assert.match(jsx, /data-popup-side/);
});

test("antd Tooltip's color: the bubble fill is colorBgSpotlight, or a colour preset's solid step", async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const tip = TEMPLATES.get('antd-tooltip');
    assert.deepEqual(tip.props.color.modes, ['default', 'primary', 'secondary', 'tertiary', 'info', 'danger', 'warning', 'success', 'neutral']);
    assert.equal(tip.tokenRoles.bg.default, 'bg-spotlight');
    assert.equal(tip.tokenRoles.bg.danger, 'preset-danger-solid');
});

test("antd v6's popup panel: every floating list, menu and panel is colorBgElevated with no border; lists and menus cast boxShadowSecondary, Popover and Tooltip dropShadowPopover", async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    // [box, corner at md, shadow key, shadow role]: the values of antd 6.7 (select/style/dropdown, date-picker/style, dropdown/style, table/style/filter, popover/style).
    const panels = {
        'antd-select': ['optionsBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-cascader': ['optionsBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-tree-select': ['optionsBox', 'radius-lg', 'shadow', 'shadow-float'],
        'antd-autocomplete': ['optionsBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-dropdown-menu': ['menuBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-profile': ['menuBox', 'radius-lg', 'shadow', 'shadow-float'],
        'antd-date-picker': ['popupBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-time-picker': ['popupBox', 'radius-lg', 'shadow', 'shadow-float'], 'antd-table-cell': ['filterPanelBox', 'radius', 'shadow', 'shadow-float'],
        'antd-popover': ['panelBox', 'radius-lg', 'dropShadow', 'shadow-popover'], 'antd-popconfirm': ['panelBox', 'radius-lg', 'dropShadow', 'shadow-popover'],
    };
    for (const [id, [box, corner, key, shadow]] of Object.entries(panels)) {
        const t = TEMPLATES.get(id), d = t.display[box];
        assert.equal(d.stroke, undefined, `${id} draws no border`);
        assert.equal(t.tokenRoles[d.fill], 'bg-elevated', `${id} fill`);
        assert.equal(t.tokenRoles[d[key]], shadow, `${id} shadow`);
        assert.equal(t.tokenRoles[d.radius].md, corner, `${id} corner`);
    }
    // A tooltip is colorBgSpotlight under the light text, with dropShadowPopover.
    const tip = TEMPLATES.get('antd-tooltip');
    assert.equal(tip.tokenRoles.bg.default, 'bg-spotlight');
    assert.equal(tip.tokenRoles[tip.display.bubble.dropShadow], 'shadow-popover');
    // The picker's calendar and time columns are the popup's: no card of their own.
    for (const id of ['antd-date-picker', 'antd-time-picker']) {
        const slot = TEMPLATES.get(id).slots.find(s => s.id === 'popupContent');
        assert.deepEqual(slot.propagate.embedded, { prop: 'embedded', value: true, only: slot.accepts.filter(a => a !== 'antd-picker-presets') });
    }
    assert.deepEqual(TEMPLATES.get('antd-time-panel').persistentStates.embedded.tokens, { bg: 'bgEmbedded', borderWidth: 'borderWidthEmbedded', radius: 'radiusEmbedded' });
    // antd's Calendar draws no border of its own, so in a picker only its fill and corner go.
    assert.deepEqual(TEMPLATES.get('antd-calendar').persistentStates.embedded.tokens, { bg: 'bgEmbedded', radius: 'radiusEmbedded' });
    // The Calendar's header line is not the card's border: it stays in a picker (antd's panel header has its colorSplit line).
    const cal = TEMPLATES.get('antd-calendar');
    assert.equal(cal.display.header.strokeWidth, 'splitWidth');
    assert.equal(cal.persistentStates.embedded.tokens.splitWidth, undefined);
});
