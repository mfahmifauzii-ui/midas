// Non-linear History DAG & Named Snapshots (Fase 6 — mirrors Bleed's `pkg/crdt/history.blood`).
// Supports branching undo/redo, per-agent-turn rollback, and named restore points.

export class HistoryDag {
    constructor(maxStates = 256) {
        this.maxStates = maxStates;
        this.nodes = [{ id: 0, parentId: null, label: 'Initial state', isAgent: false, agentTurnId: null, snapshot: null, createdAt: Date.now() }];
        this.headId = 0;
        this.nextId = 1;
        this.snapshots = [];
    }

    /** Records a new state branching from `headId`. */
    push(label, snapshot = null, { isAgent = false, agentTurnId = null } = {}) {
        const node = {
            id: this.nextId++,
            parentId: this.headId,
            label,
            isAgent: Boolean(isAgent),
            agentTurnId,
            snapshot,
            createdAt: Date.now(),
        };
        this.nodes.push(node);
        this.headId = node.id;
        if (this.nodes.length > this.maxStates) {
            const oldest = this.nodes[1];
            if (oldest && oldest.id !== this.headId) this.nodes.splice(1, 1);
        }
        return node;
    }

    /** Moves head to parent state. */
    undo() {
        const cur = this.nodes.find(n => n.id === this.headId);
        if (!cur || cur.parentId == null) return null;
        this.headId = cur.parentId;
        return this.nodes.find(n => n.id === this.headId) ?? null;
    }

    /** Moves head to the latest child branching from the current state. */
    redo() {
        const children = this.nodes.filter(n => n.parentId === this.headId);
        if (!children.length) return null;
        const latest = children[children.length - 1];
        this.headId = latest.id;
        return latest;
    }

    /** Rolls back all contiguous states sharing the current head's `agentTurnId` in one click. */
    undoAgentTurn() {
        const cur = this.nodes.find(n => n.id === this.headId);
        if (!cur?.agentTurnId) return null;
        const turnId = cur.agentTurnId;
        let ptr = cur;
        while (ptr && ptr.agentTurnId === turnId && ptr.parentId != null) {
            ptr = this.nodes.find(n => n.id === ptr.parentId);
        }
        if (!ptr) return null;
        this.headId = ptr.id;
        return ptr;
    }

    /** Saves a named snapshot pointing at the current head state. */
    saveSnapshot(name) {
        const snap = {
            id: `snap_${Date.now().toString(36)}_${this.snapshots.length + 1}`,
            name: String(name || `Snapshot ${this.snapshots.length + 1}`),
            nodeId: this.headId,
            createdAt: Date.now(),
        };
        this.snapshots.push(snap);
        return snap;
    }

    /** Restores head to a saved snapshot's node. */
    restoreSnapshot(snapId) {
        const snap = this.snapshots.find(s => s.id === snapId);
        if (!snap) return null;
        const target = this.nodes.find(n => n.id === snap.nodeId);
        if (!target) return null;
        this.headId = target.id;
        return target;
    }
}
