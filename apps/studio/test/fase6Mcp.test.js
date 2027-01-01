import test from 'node:test';
import assert from 'node:assert/strict';
import { createMcpSession, mcpTools, openDocument } from '@midas/builder-core';

test('Fase 6: MCP tool registry covers design, layout, variables, behavior, photo, shaders, comments, preview', () => {
    const tools = mcpTools();
    assert.ok(tools.length >= 14, `expected >= 14 MCP tools, got ${tools.length}`);
    const names = new Set(tools.map(t => t.name));
    for (const req of [
        'get_file', 'get_page', 'get_numbered_preview',
        'apply_changes', 'set_layout',
        'list_variables', 'set_variable_value',
        'get_behavior', 'set_behavior_prop',
        'list_photo_adjustments', 'apply_photo_adjustment',
        'list_live_shaders', 'apply_live_shader',
        'list_comments', 'add_comment',
    ]) {
        assert.ok(names.has(req), `missing MCP tool: ${req}`);
    }
});

test('Fase 6: timed permissions, expiry, revoke, and granular scope enforcement', () => {
    const now = 1_000_000;
    const s = createMcpSession({
        id: 'sess-1',
        agentName: 'Claude Code',
        access: 'comment',
        duration: '15m',
        scope: { pageIds: ['p1'], layerIds: ['btn-1'] },
        nowMs: now,
    });
    const st = s.status(now);
    assert.equal(st.active, true);
    assert.equal(st.access, 'comment');
    assert.equal(st.duration, '15m');
    assert.equal(st.remainingMs, 15 * 60 * 1000);

    assert.equal(s.authorize('read', { pageId: 'p1', layerId: 'btn-1', nowMs: now + 1000 }), true);
    assert.equal(s.authorize('comment', { pageId: 'p1', layerId: 'btn-1', nowMs: now + 1000 }), true);
    assert.throws(() => s.authorize('edit', { pageId: 'p1', layerId: 'btn-1', nowMs: now + 1000 }), /access denied/);
    assert.throws(() => s.authorize('comment', { pageId: 'p2', layerId: 'btn-1', nowMs: now + 1000 }), /scope denied/);
    assert.throws(() => s.authorize('comment', { pageId: 'p1', layerId: 'other', nowMs: now + 1000 }), /scope denied/);
    assert.throws(() => s.authorize('read', { pageId: 'p1', layerId: 'btn-1', nowMs: now + 15 * 60 * 1000 }), /expired/);

    s.revoke(now + 2000);
    assert.equal(s.status(now + 2000).active, false);
    assert.throws(() => s.authorize('read', { pageId: 'p1', layerId: 'btn-1', nowMs: now + 2000 }), /revoked/);
    s.free();
});

test('Fase 6: numbered layer previews and one-click agentTurn undo label', () => {
    const doc = openDocument(JSON.stringify({
        pages: [{
            id: 'p1',
            name: 'Main',
            nodes: [
                { id: 'f1', type: 'frame', name: 'Card', x: 10, y: 20, w: 300, h: 180 },
                { id: 't1', parentId: 'f1', type: 'text', name: 'Heading', x: 16, y: 12, w: 200, h: 28, text: 'Midas MCP' },
            ],
        }],
    }));
    const prev = doc.numberedPreview('p1');
    assert.equal(prev.totalLayers, 2);
    assert.equal(prev.items[0].badge, '#1');
    assert.equal(prev.items[1].badge, '#2');
    assert.equal(prev.byNumber['2'], 't1');
    assert.ok(prev.svgOverlay.includes('data-layer-id="f1"'));
    assert.ok(prev.svgOverlay.includes('#2'));

    const s = createMcpSession({ agentName: 'Cursor', access: 'edit', duration: '4h', nowMs: 5000 });
    const turn = s.beginTurn('Update hero card', 5000);
    assert.ok(turn.label.startsWith('agentTurn:turn-1'));
    const done = s.commitTurn(5100);
    assert.equal(done.id, turn.id);
    assert.equal(s.status(5200).lastTurn.id, turn.id);

    const rpc = s.handleRpc({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_live_shaders', arguments: {} } }, 5300);
    assert.equal(rpc.result.isError, false);
    assert.equal(rpc.result.structuredContent.shaders.length, 14);

    s.free();
    doc.free();
});
