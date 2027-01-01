import test from 'node:test';
import assert from 'node:assert/strict';
import { HistoryDag } from '../src/engine/historyDag.js';
import { auditDomA11y } from '../src/engine/uiAudit.js';

test('HistoryDag branches, undoes agent turns in one step, and restores named snapshots', () => {
    const h = new HistoryDag();
    const s1 = h.push('Move box');
    const snap = h.saveSnapshot('Before AI');
    h.push('AI edit 1', null, { isAgent: true, agentTurnId: 't1' });
    h.push('AI edit 2', null, { isAgent: true, agentTurnId: 't1' });
    assert.equal(h.undoAgentTurn().id, s1.id);
    h.push('Manual branch');
    assert.equal(h.restoreSnapshot(snap.id).id, s1.id);
    assert.equal(h.redo().label, 'Manual branch');
});

test('auditDomA11y detects duplicate IDs, unnamed buttons and missing img alt', () => {
    const mockRoot = {
        querySelectorAll(sel) {
            if (sel === '[id]') return [{ getAttribute: () => 'dup' }, { getAttribute: () => 'dup' }];
            if (sel === 'button') return [{ textContent: '', getAttribute: () => '' }];
            if (sel === 'img') return [{ hasAttribute: () => false }];
            return [];
        },
    };
    const codes = new Set(auditDomA11y(mockRoot).map(i => i.code));
    assert.deepEqual([...codes].sort(), ['button-no-name', 'duplicate-id', 'img-no-alt']);
});
