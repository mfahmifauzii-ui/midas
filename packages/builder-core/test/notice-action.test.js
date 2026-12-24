// Show notification: a Prototype action that names a top-level frame holding notices; Play floats them, the player only says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePrototype } from '../src/prototype/validate.js';
import { respond, createPlayer } from '../src/prototype/player.js';
import { actionPatch } from '../src/prototype/play.js';
import { rewriteAction } from '../src/prototype/plan.js';

const doc = actions => ({
    pages: [{ id: 'p', name: 'Page', nodes: [
        { id: 'screen', type: 'frame', parentId: null, prototype: { version: 2, interactions: [{ id: 'i', trigger: { type: 'on-click' }, actions }] } },
        { id: 'notices', type: 'frame', parentId: null },
        { id: 'inner', type: 'frame', parentId: 'screen' },
    ] }],
});

test('the action names a top-level frame and nothing else', () => {
    assert.deepEqual(validatePrototype(doc([{ type: 'show-notification', destinationId: 'notices' }])), []);
    assert.deepEqual(validatePrototype(doc([{ type: 'show-notification', destinationId: 'inner' }])).map(p => p.code), ['destination-not-frame']);
    assert.deepEqual(validatePrototype(doc([{ type: 'show-notification', destinationId: 'gone' }])).map(p => p.code), ['destination-missing']);
    assert.deepEqual(validatePrototype(doc([{ type: 'show-notification', destinationId: 'notices', placement: 'top' }])).map(p => p.code), ['action-shape']);
});

test('the player keeps the frame and says which notices to show', () => {
    const ctx = { interactionsOf: id => (id === 'screen' ? doc([])['pages'][0].nodes[0].prototype.interactions.map(i => ({ ...i, actions: [{ type: 'show-notification', destinationId: 'notices' }] })) : []), frames: ['screen', 'notices'], valueOf: () => undefined };
    const state = createPlayer('screen');
    const out = respond(state, { type: 'pointer', nodeId: 'screen', trigger: 'on-click' }, ctx);
    assert.equal(out.state.current, 'screen');
    assert.deepEqual(out.effects.filter(e => e.type === 'show-notification'), [{ type: 'show-notification', frameId: 'notices' }]);
});

test('the panel makes the action with the first frame, and a rename follows it', () => {
    assert.deepEqual(actionPatch({ type: 'back' }, 'action', 'show-notification', { trigger: 'on-click', firstDestination: 'notices' }), { type: 'show-notification', destinationId: 'notices' });
    assert.throws(() => actionPatch({ type: 'back' }, 'action', 'show-notification', { trigger: 'while-hovering', firstDestination: 'notices' }), /cannot show a notification/);
    assert.deepEqual(rewriteAction({ type: 'show-notification', destinationId: 'notices' }, id => `${id}-copy`, []), { type: 'show-notification', destinationId: 'notices-copy' });
    const dropped = [];
    assert.equal(rewriteAction({ type: 'show-notification', destinationId: 'notices' }, () => null, dropped), undefined);
    assert.deepEqual(dropped, ['notices']);
});
