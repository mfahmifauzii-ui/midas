import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WORKSPACE, toggleToolkit, toggleMinimizeChrome, togglePinnedTool } from '../src/engine/workspaceLayout.js';

test('workspaceLayout toggles Full Toolkit, Minimize Chrome and Customize Toolbar', () => {
    const full = toggleToolkit(DEFAULT_WORKSPACE);
    assert.equal(full.toolkit, 'full');
    assert.equal(full.showToolStrip, true);
    assert.equal(full.showMenuBar, true);
    const back = toggleToolkit(full);
    assert.equal(back.toolkit, 'essentials');
    assert.equal(back.showToolStrip, false);

    assert.equal(toggleMinimizeChrome(DEFAULT_WORKSPACE).chrome, 'minimized');
    const custom = togglePinnedTool(DEFAULT_WORKSPACE, 'slice');
    assert.ok(custom.pinnedTools.includes('slice'));
    assert.ok(!togglePinnedTool(custom, 'slice').pinnedTools.includes('slice'));
});
