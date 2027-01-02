import test from 'node:test';
import assert from 'node:assert/strict';
import { photoHudForTool, renderPhotoHudHtml } from './photoHud.js';

test('photoHudForTool returns default quick actions for select', () => {
    const items = photoHudForTool('select');
    const actions = items.filter(i => i.kind === 'btn').map(i => i.action);
    assert.deepEqual(actions, ['remove-bg', 'select-subject', 'looks', 'crop', 'transform']);
});

test('photoHudForTool returns tool-specific contextual HUD controls', () => {
    assert.ok(photoHudForTool('crop').some(i => i.action === 'crop-ratio:16:9'));
    assert.ok(photoHudForTool('liquify').some(i => i.param === 'strength'));
    assert.ok(photoHudForTool('brush').some(i => i.param === 'hardness'));
    assert.ok(photoHudForTool('marqueeRect').some(i => i.action === 'sel-invert'));
    assert.ok(photoHudForTool('gradient').some(i => i.action === 'grad-reverse'));
});

test('renderPhotoHudHtml renders sliders with current values and buttons', () => {
    const html = renderPhotoHudHtml('brush', { size: 42, opacity: 75 });
    assert.match(html, /class="ptb-label">Brush<\/span>/);
    assert.match(html, /data-ptb-param="size"/);
    assert.match(html, /value="42"/);
    assert.match(html, /value="75"/);
    assert.match(html, /data-ptb-action="tool-done"/);
});
