import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCommentPinsHtml, hitTestCommentPin } from '../src/engine/commentsOverlay.js';

test('renderCommentPinsHtml projects pins/region boxes and hitTestCommentPin finds targets', () => {
    const comments = [
        { id: 'c1', num: 1, x: 100, y: 80, w: 0, h: 0, authorName: 'A', body: 'Pin', isAgent: false, resolved: false },
        { id: 'c2', num: 2, x: 20, y: 20, w: 60, h: 40, authorName: 'AI', body: 'Box', isAgent: true, resolved: false },
        { id: 'c3', num: 3, x: 10, y: 10, w: 0, h: 0, authorName: 'B', body: 'Old', isAgent: false, resolved: true },
    ];
    const html = renderCommentPinsHtml(comments, { zoom: 2, panX: 10, panY: 5, showResolved: false });
    assert.ok(html.includes('left:210px;top:165px'));
    assert.ok(html.includes('is-agent'));
    assert.ok(!html.includes('Old'));
    assert.equal(hitTestCommentPin(comments, 105, 85)?.id, 'c1');
    assert.equal(hitTestCommentPin(comments, 50, 40)?.id, 'c2');
    assert.equal(hitTestCommentPin(comments, 500, 500), null);
});
