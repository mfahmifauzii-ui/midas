import test from 'node:test';
import assert from 'node:assert/strict';
import { modelFor } from './helpers/box-template.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/index.js';

/** The last value each declaration ends with across the rules of one selector. */
const finalOf = (css, selector) => Object.fromEntries(css.split('}').filter(r => r.split('{')[0].trim() === selector).flatMap(r => r.split('{')[1].split(';').map(d => d.split(':').map(s => s.trim())).filter(d => d.length === 2)));

test('a box that fills across and down keeps both while the root turns (Descriptions Item content)', () => {
    const m = modelFor(TEMPLATES.get('antd-descriptions-item'));
    const { files } = generateComponent(m.template, m.binding, m.variables, 'DescriptionsItem', m.frame, id => m.created.filter(n => n.parentId === id));
    const css = Object.entries(files).find(([name]) => name.endsWith('.css'))[1];
    for (const option of ['horizontal', 'vertical']) {
        const box = finalOf(css, `.antd-descriptions-item[data-layout="${option}"] .antd-descriptions-item-contentBox`);
        // Down a column whose height follows its content, only a percentage basis keeps the content's height.
        assert.equal(box.flex, option === 'vertical' ? '1 1 0%' : '1 1 0', option);
        assert.equal(box['align-self'], 'stretch', option);
    }
});
