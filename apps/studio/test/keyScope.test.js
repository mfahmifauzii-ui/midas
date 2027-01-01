import test from 'node:test';
import assert from 'node:assert/strict';
import { KeyScope, resolveKeyScope, canRunShortcut } from '../src/engine/keyScope.js';

test('resolveKeyScope prioritizes Modal and TextEdit over canvas modes', () => {
    assert.equal(resolveKeyScope({ modalOpen: true, editingText: true, mode: 'photo' }), KeyScope.Modal);
    assert.equal(resolveKeyScope({ editingText: true, mode: 'vector' }), KeyScope.TextEdit);
    assert.equal(resolveKeyScope({ mode: 'photo' }), KeyScope.Photo);
    assert.equal(resolveKeyScope({ mode: 'draw' }), KeyScope.Vector);
    assert.equal(resolveKeyScope({ mode: 'dev' }), KeyScope.Code);
    assert.equal(resolveKeyScope({ mode: 'develop' }), KeyScope.Develop);
    assert.equal(resolveKeyScope({}), KeyScope.Design);
});

test('canRunShortcut isolates mode shortcuts and allows global fallthrough only', () => {
    assert.equal(canRunShortcut(KeyScope.Photo, KeyScope.Design), false);
    assert.equal(canRunShortcut(KeyScope.Photo, KeyScope.Photo), true);
    assert.equal(canRunShortcut(KeyScope.Design, KeyScope.TextEdit, 'KeyR'), false);
    assert.equal(canRunShortcut(KeyScope.Global, KeyScope.Modal, 'Mod+KeyK'), true);
    assert.equal(canRunShortcut(KeyScope.Global, KeyScope.Design), true);
});
