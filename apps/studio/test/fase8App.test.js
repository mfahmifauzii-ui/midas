import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppShell, createPlayCompiler, openDocument } from '@midas/builder-core';

test('Fase 8: AppShell manages all 9 panels, modes, and floating windows', () => {
    const shell = createAppShell();
    const initial = shell.state();
    assert.equal(initial.migratedPanels.length, 9);
    assert.equal(initial.rightPanel, 'design');

    const afterPhoto = shell.dispatch({ type: 'setMode', mode: 'photo' });
    assert.equal(afterPhoto.rightPanel, 'photoAdjustments');

    const afterWin = shell.dispatch({
        type: 'openWindow',
        id: 'shader-win',
        title: 'Shader Editor',
        panel: 'shaderEditor',
        x: 100, y: 100, w: 480, h: 360,
    });
    assert.equal(afterWin.floatingWindows['shader-win'].open, true);
    shell.free();
});

test('Fase 8: Incremental Play Compiler emits minimal patches on edit', () => {
    const doc = openDocument(JSON.stringify({
        pages: [{
            id: 'p1',
            nodes: [
                { id: 'box', type: 'frame', x: 0, y: 0, w: 200, h: 80, fill: '#111111' },
                { id: 'lbl', type: 'text', x: 12, y: 12, w: 120, h: 24, text: 'Hello' },
            ],
        }],
    }));
    const compiler = createPlayCompiler();
    const first = compiler.compileDelta(doc, 'p1');
    assert.equal(first.length, 2);
    assert.equal(first[0].op, 'insert');

    const noop = compiler.compileDelta(doc, 'p1');
    assert.equal(noop.length, 0);

    doc.apply([{ op: 'set', on: ['node', 'lbl'], path: ['text'], value: 'Updated' }]);
    const delta = compiler.compileDelta(doc, 'p1');
    assert.equal(delta.length, 1);
    assert.equal(delta[0].op, 'updateText');
    assert.equal(delta[0].id, 'lbl');
    assert.equal(delta[0].text, 'Updated');

    compiler.free();
    doc.free();
});
