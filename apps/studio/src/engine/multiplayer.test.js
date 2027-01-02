import test from 'node:test';
import assert from 'node:assert/strict';
import { MultiplayerClient, encodeDropHash, decodeDropHash, renderRemoteCursorsHtml } from './multiplayer.js';

test('encodeDropHash and decodeDropHash round-trip #drop= tokens', () => {
    const h = encodeDropHash('abc_123-XYZ');
    assert.equal(h, '#drop=abc_123-XYZ');
    assert.equal(decodeDropHash(h), 'abc_123-XYZ');
    assert.equal(decodeDropHash('#s=mds1_something'), null);
});

test('renderRemoteCursorsHtml excludes self and other pages', () => {
    const html = renderRemoteCursorsHtml([
        { peerId: 'me', name: 'Me', pageId: 'p1', cursorX: 1, cursorY: 2 },
        { peerId: 'u2', name: 'Budi', pageId: 'p1', cursorX: 120, cursorY: 45, color: '#1d4ed8', spotlight: true },
        { peerId: 'u3', name: 'Sari', pageId: 'p2', cursorX: 10, cursorY: 10 },
    ], 'p1', 'me');
    assert.doesNotMatch(html, /Me/);
    assert.doesNotMatch(html, /Sari/);
    assert.match(html, /Budi · Presenting/);
    assert.match(html, /translate\(120\.0px,45\.0px\)/);
});

test('MultiplayerClient connects, joins, tracks presence, and relays ops', () => {
    const sent = [];
    const handlers = {};
    const fakeWs = {
        readyState: 1,
        send(s) { sent.push(JSON.parse(s)); },
        addEventListener(type, fn) { handlers[type] = fn; },
        close() {},
    };
    const events = [];
    const client = new MultiplayerClient({
        url: 'ws://localhost:4000/ws',
        roomId: 'doc-1',
        peerId: 'p-1',
        name: 'Fahmi',
        pageId: 'page-1',
        createSocket: () => fakeWs,
    });
    client.onChange(ev => events.push(ev));
    client.connect();
    handlers.open();
    assert.equal(sent[0].type, 'join');
    handlers.message({ data: JSON.stringify({ type: 'op', seq: 7, pageId: 'page-1', payload: { k: 'x' } }) });
    assert.equal(client.lastSeq, 7);
    assert.equal(events[0].type, 'op');
    client.sendCursor(50, 80);
    client.follow('p-2');
    client.spotlight(true);
    assert.equal(sent.length, 4);
    client.disconnect();
});
