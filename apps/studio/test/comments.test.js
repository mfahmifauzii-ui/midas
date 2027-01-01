import test from 'node:test';
import assert from 'node:assert/strict';
import { createComment, filterComments, addReply, renderCommentsListHtml } from '../src/engine/comments.js';

test('canvas comments support numbering, region boxes, replies, filtering and HTML rendering', () => {
    const c1 = createComment([], { pageId: 'p1', nodeId: 'n1', x: 10, y: 20, body: 'Fix padding' });
    const c2 = createComment([c1], { pageId: 'p1', x: 40, y: 50, w: 120, h: 60, authorName: 'AI', isAgent: true, body: 'Check contrast' });
    assert.equal(c1.num, 1);
    assert.equal(c2.num, 2);
    assert.equal(c2.w, 120);
    assert.equal(c2.isAgent, true);

    const c1Replied = addReply(c1, { authorName: 'Fahmi', body: 'Done' });
    assert.equal(c1Replied.replies.length, 1);
    const resolved = { ...c1Replied, resolved: true };

    assert.equal(filterComments([resolved, c2], { pageId: 'p1', showResolved: false }).length, 1);
    assert.equal(filterComments([resolved, c2], { pageId: 'p1', showResolved: true }).length, 2);

    const html = renderCommentsListHtml([resolved, c2], { showResolved: true });
    assert.ok(html.includes('Agent'));
    assert.ok(html.includes('Check contrast'));
    assert.ok(html.includes('Reopen'));
});
