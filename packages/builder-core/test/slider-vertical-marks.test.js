// Slider vertical and marks (antd): the standing rail's ratio takes a share of its height, the marks text gives labels at their points, and the export draws both.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { activeRatioSpec, ratioSpecsOf } from '../src/behavior-engine/ratio.js';
import { markCentre, parseMarks } from '../src/behavior-engine/slider-marks.js';
import { modelFor } from './helpers/box-template.js';

const slider = TEMPLATES.get('antd-slider');
const out = (() => { const m = modelFor(slider); return generateComponent(slider, m.binding, m.variables, 'Slider', m.frame, id => m.created.filter(n => n.parentId === id)); })();

test('the marks text is value:label by commas; a value alone is its own label, a mark that is no number is left out', () => {
    assert.deepEqual(parseMarks('0:0°C, 26:26°C, 37, x:bad, 100:'), [{ value: 0, label: '0°C' }, { value: 26, label: '26°C' }, { value: 37, label: '37' }, { value: 100, label: '' }]);
    assert.deepEqual(parseMarks(''), []);
    // A mark's middle is where the thumb's centre stands at that value: half a thumb in, then its share of the room the thumb leaves.
    assert.equal(markCentre({ value: 0, min: 0, max: 100, rail: 240, thumb: 20 }), 10);
    assert.equal(markCentre({ value: 50, min: 0, max: 100, rail: 240, thumb: 20 }), 120);
    assert.equal(markCentre({ value: 150, min: 0, max: 100, rail: 240, thumb: 20 }), 230);
});

test('a vertical Slider stands its own rail up: the ratio takes a share of that rail\'s height while vertical holds', () => {
    assert.deepEqual(validateTemplateSchema(slider, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(ratioSpecsOf(slider.ratio).map(s => [s.rail, s.thumb, s.axis, s.layers.map(l => l.layer)]), [['rail', 'thumb', 'width', ['lead', 'fill']], ['railV', 'thumbV', 'height', ['leadV', 'fillV']]]);
    assert.equal(activeRatioSpec(slider.ratio, { vertical: true }).axis, 'height');
    assert.equal(activeRatioSpec(slider.ratio, { vertical: false }).axis, 'width');
    // The column holds the standing layers top down at its end, so the minimum is at the bottom.
    assert.deepEqual(slider.anatomy.filter(a => a.parent === 'railV').map(a => a.id), ['thumbV', 'fillV', 'thumbStartV', 'leadV']);
    assert.equal(slider.anatomy.find(a => a.id === 'railV').primaryAlign, 'end');
    const css = out.files['Slider.css'];
    assert.match(css, /\.antd-slider \.antd-slider-fillV \{ height: calc\(\(100% - var\(--antd-slider-thumb-size\)\) \* var\(--antd-slider-ratio-fillV\)\); \}/);
    assert.match(css, /\.antd-slider\[data-vertical="true"\] \.antd-slider-railV \{\n  flex: none;\n  align-self: stretch;\n\}/);
    assert.match(out.files['Slider.tsx'], /'--antd-slider-ratio-fillV': String\(ratioShare\(range \? start : min, value, min, max\)\)/);
});

test('the export draws each mark at its point along the rail, or up a standing one', () => {
    const tsx = out.files['Slider.tsx'];
    assert.match(tsx, /\{parseMarks\(marks\)\.map\(m => <span key=\{m\.value\} className="antd-slider-mark" style=\{\{ position: "absolute", whiteSpace: "nowrap", \.\.\.\(reverse \? \{ right: `calc\(var\(--antd-slider-thumb-size\) \/ 2 \+ \(100% - var\(--antd-slider-thumb-size\)\) \* \$\{/);
    assert.match(tsx, /\{ bottom: `calc\(var\(--antd-slider-thumb-size\) \/ 2/);
    // Reversed (antd's reverse), each rail runs from its other end.
    assert.match(out.files['Slider.css'], /\.antd-slider\[data-reverse\] \.antd-slider-rail \{\n  flex-direction: row-reverse;\n\}/);
    assert.match(out.files['Slider.css'], /\.antd-slider\[data-reverse\] \.antd-slider-railV \{\n  flex-direction: column-reverse;\n\}/);
    assert.match(tsx, /function parseMarks\(text: unknown\)/);
    assert.match(out.files['Slider.css'], /\.antd-slider-mark \{\n  color: var\(--antd-slider-mark-fg\);/);
});

test('the slider fields are checked: a marks frame that is not in the anatomy is refused', () => {
    const broken = { ...slider, slider: { ...slider.slider, marks: { ...slider.slider.marks, box: 'nowhere' }, partsV: ['leadV', 'fillV'] } };
    const problems = validateTemplateSchema(broken);
    assert.ok(problems.some(p => p.startsWith('slider marks')), 'marks');
    assert.ok(problems.some(p => p.startsWith('slider vertical')), 'vertical parts');
});

test('each mark puts a dot on the rail, under the thumb, ringed in the primary colour once reached; Included off leaves the rail one colour', () => {
    const tsx = out.files['Slider.tsx'], css = out.files['Slider.css'];
    assert.deepEqual(slider.persistentStates.excluded.tokens, { fill: 'track' });
    assert.equal(slider.props.included.default, true);
    // Before the thumb in the rail: painted under it.
    const rail = tsx.slice(tsx.indexOf('<div className="antd-slider-rail">'), tsx.indexOf('<div className="antd-slider-railV">'));
    assert.ok(rail.indexOf('antd-slider-dot') > 0 && rail.indexOf('antd-slider-dot') < rail.indexOf('className="antd-slider-thumb"'));
    assert.match(rail, /data-reached=\{\(included !== false && m\.value >= \(range \? Number\(start\) : Number\(min\)\) && m\.value <= Number\(value\)\) \|\| undefined\}/);
    assert.match(css, /\.antd-slider-dot\[data-reached\] \{\n  border-color: var\(--antd-slider-dot-border-active\);\n\}/);
    assert.match(css, /\.antd-slider-rail,\n\.antd-slider-railV \{\n  position: relative;\n\}/);
});

test('a thumb carries its value bubble while hovered, focused or dragged (antd tooltip, on by default)', async () => {
    const tsx = out.files['Slider.tsx'], css = out.files['Slider.css'];
    assert.equal(slider.props.tooltip.default, true);
    assert.match(tsx, /<div className="antd-slider-thumb">\n\s+\{tooltip && <span className="antd-slider-tip">\{tipLabel\(tooltipFormat, value\)\}<\/span>\}/);
    assert.match(tsx, /<div className="antd-slider-thumbStart">\n\s+\{tooltip && <span className="antd-slider-tip">\{tipLabel\(tooltipFormat, start\)\}<\/span>\}/);
    // Its text is the format with {value}, on its placement (auto: above across, right of a standing slider).
    const { tipLabel } = await import('../src/behavior-engine/slider-marks.js');
    assert.equal(tipLabel('{value}%', 30), '30%');
    assert.match(tsx, /data-tooltip-placement=\{tooltipPlacement\}/);
    assert.match(css, /\.antd-slider\[data-tooltip-placement="auto"\]\[data-vertical="true"\] \.antd-slider-tip \{\n  top: 50%;\n  left: calc\(100% \+ var\(--antd-slider-tip-gap\)\);/);
    assert.match(css, /\.antd-slider-thumb:hover > \.antd-slider-tip,\n/);
    assert.match(css, /\.antd-slider\[data-slider-dragging\] \.antd-slider-thumb > \.antd-slider-tip/);
});
