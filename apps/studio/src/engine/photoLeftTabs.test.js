import test from 'node:test';
import assert from 'node:assert/strict';
import {
    renderPhotoLeftSubtabsHtml,
    renderChannelsListHtml,
    renderHistoryListHtml,
    renderStatesListHtml,
    DEFAULT_CHANNELS,
} from './photoLeftTabs.js';

test('renderPhotoLeftSubtabsHtml marks active tab', () => {
    const html = renderPhotoLeftSubtabsHtml('channels');
    assert.match(html, /data-photo-left-tab="channels"[^>]*aria-selected="true"/);
    assert.match(html, /data-photo-left-tab="layers"[^>]*aria-selected="false"/);
});

test('renderChannelsListHtml renders toggles for RGB/A channels', () => {
    const html = renderChannelsListHtml(DEFAULT_CHANNELS);
    assert.match(html, /data-channel-toggle="rgb"/);
    assert.match(html, /data-channel-toggle="a"/);
});

test('renderHistoryListHtml handles empty and populated lists', () => {
    assert.match(renderHistoryListHtml([]), /No history states yet/);
    const html = renderHistoryListHtml([{ label: 'Blur' }, { label: 'Crop' }], 1);
    assert.match(html, /data-history-index="1"/);
    assert.match(html, /Crop/);
});

test('renderStatesListHtml renders save button and saved states', () => {
    const empty = renderStatesListHtml([]);
    assert.match(empty, /data-photo-state-add="1"/);
    const html = renderStatesListHtml([{ name: 'Warm grade' }]);
    assert.match(html, /Warm grade/);
    assert.match(html, /data-photo-state-apply="0"/);
});
