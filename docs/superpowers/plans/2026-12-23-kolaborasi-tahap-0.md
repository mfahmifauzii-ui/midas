# Collaboration Stage 0 (Yjs spike) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Answer, with numbers and tests, whether Yjs can carry Midas collaboration, before any product code.

**Architecture:** Throwaway code in `spikes/yjs/` (its own `package.json`, outside the npm workspaces) mirrors a real `.midas` file into a Yjs document and measures it. The only product of this stage is `docs/superpowers/specs/2026-12-23-kolaborasi-hasil-uji.md`.

**Tech Stack:** `yjs`, `@hocuspocus/server`, `@hocuspocus/provider`, `fastify`, `node --test`, the Studio browser harness.

**Spec:** `docs/superpowers/specs/2026-12-23-kolaborasi-design.md` (approved 2026-12-23)

## Global Constraints

- No change under `apps/` or `packages/`; no new dependency in their `package.json`.
- Work on branch `spike/yjs`; `spikes/yjs/node_modules` is never committed.
- Test inputs: `scripts/ant-design/Ant Design.midas` (9 pages) and `.artifacts/perf-20000.midas` (if missing: `node scripts/perf-baseline.mjs`).
- Check the Yjs and Hocuspocus documentation for every API before using it; this plan does not vouch for their signatures.
- A failed threshold is a result, not a bug to tune away: record it.

## Review Focus

- Offline editor reconnects after others edited the same property: the offline value must end on top (Task 2).
- One tab deletes a layer another is editing: the delete holds, no half layer remains (Task 2).
- Two tabs reparent frames into each other: the cycle is detected, not looped on (Task 2).
- Undo after a remote change to the same layer: the remote change to other properties survives (Task 2).
- Merged result that no single tab ever produced fails the behavior check: found and reported (Task 4).

---

### Task 1: Mirror a document into Yjs and back

**Files:**
- Create: `spikes/yjs/package.json`, `spikes/yjs/mirror.mjs`
- Test: `spikes/yjs/mirror.test.mjs`

**Interfaces:**
- Produces: `toY(data) -> Y.Doc`; `fromY(ydoc) -> data`. Layout: map `meta` (every top-level key but `pages` and `assets`); map `pages` (page id -> Y.Map of page fields, plus `nodes`: Y.Map of node id -> Y.Map, one entry per node property). Layer order is a number `z` on each node (the array index; fractional indexing is stage 1).

- [ ] **Step 1: Write the failing test**

```js
for (const file of [ANT, PERF]) test(`round trip ${file}`, () => {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const { assets, ...expected } = data;
  assert.deepStrictEqual(fromY(toY(data)), expected);
});
```

- [ ] **Step 2:** `node --test` in `spikes/yjs` — expected FAIL: `toY` is not defined.
- [ ] **Step 3:** Implement `toY` and `fromY` in `mirror.mjs`; `fromY` sorts nodes by `z` and drops `z`.
- [ ] **Step 4:** `node --test` — expected PASS.
- [ ] **Step 5:** Commit `spike: mirror a Midas document into Yjs`.

### Task 2: Conflicts, offline, undo

**Files:**
- Create: `spikes/yjs/ops.mjs`
- Test: `spikes/yjs/conflict.test.mjs`

**Interfaces:**
- Consumes: `toY`, `fromY`.
- Produces: `fork(doc) -> Y.Doc` (a second client holding the same state); `sync(a, b)` (exchange updates both ways); `replay(doc, changes)` where `changes = [{ pageId, nodeId, prop, value }]`, applied in one transaction with origin `LOCAL`; `undoFor(doc) -> Y.UndoManager` over `meta` and `pages`, tracking only `LOCAL`, one stack item per transaction; `cyclesOf(data) -> string[]` (ids of nodes on a parent cycle).

- [ ] **Step 1: Write the failing tests**, each on a two-page fixture built in the test file:
  - `different properties both survive`: A sets `fill`, B sets `name`, `sync` -> both values on both docs.
  - `concurrent same property converges`: repeat 50 times with fresh docs; both docs always equal; record how often B (the later write) wins.
  - `offline replay ends on top`: B queues `fill`; A sets `fill` later; B first `sync`s, then `replay`s, then `sync`s -> both show B's value, 50 of 50.
  - `delete beats edit`: A deletes a node, B edits it, `sync` -> node absent on both.
  - `cycle is detected`: A sets X.parentId = Y, B sets Y.parentId = X, `sync` -> `cyclesOf` returns `['X','Y']`.
  - `undo reverts only my change`: A changes `fill`, B changes `name`, `sync`, A undoes -> `fill` old, `name` new.
  - `one undo step across a page and variables`: one transaction changes a node on page 2 and a variable in `meta`; one undo reverts both.
- [ ] **Step 2:** `node --test conflict.test.mjs` — expected FAIL: `fork` is not defined.
- [ ] **Step 3:** Implement the five functions in `ops.mjs`.
- [ ] **Step 4:** `node --test` — expected PASS. A test that Yjs itself cannot satisfy stays failing and goes in the report.
- [ ] **Step 5:** Commit `spike: conflict, offline and undo behaviour`.

### Task 3: Size and speed, one document per file or per page

**Files:**
- Create: `spikes/yjs/measure.mjs`

**Interfaces:**
- Consumes: `toY`, `fromY`.
- Produces: one table row per (file, layout): JSON bytes, encoded state bytes, ms to apply the state into an empty doc, ms `fromY`, heap bytes added, encoded bytes of a one-property edit. Per-page layout = one `Y.Doc` per page plus one for `meta`.

- [ ] **Step 1:** Write `measure.mjs`; run each row in its own process with `node --expose-gc measure.mjs <file> <file|page>`.
- [ ] **Step 2:** Run all four rows. Check against: apply <= 2000 ms, encoded <= 2x JSON, heap <= 5x JSON, one-property edit < 1 KB.
- [ ] **Step 3:** Commit `spike: Yjs size and load measurements`.

### Task 4: Derived component state after a merge

**Files:**
- Create: `spikes/yjs/derived.mjs`
- Test: `spikes/yjs/derived.test.mjs`, and a temporary `apps/studio/test/browser/zz-spike-derived.browser.test.mjs` (never committed)

**Interfaces:**
- Consumes: `toY`, `fork`, `sync`, `replay`; `behaviorProblem(doc)` and `diagnoseDocument(doc)` from `packages/builder-core/src/index.js`.
- Produces: `spikes/yjs/out/merged-<case>.midas`.

- [ ] **Step 1: Write the test** on `scripts/fixtures/behavior-fixture.midas`, three cases: (a) A changes a property of a master, B offline copies an instance of it with new ids; (b) A deletes a master, B adds an instance of it; (c) A and B each set a different prop on the same instance. After `sync`, record `behaviorProblem` and the findings of `diagnoseDocument` that the unmerged fixture does not have; write the `.midas`.
- [ ] **Step 2:** `node --test derived.test.mjs` — it passes when all three files are written; the findings are printed.
- [ ] **Step 3:** In the browser test (harness: `apps/studio/test/browser/harness.mjs`), import each merged file, make one unrelated edit, and record: does the file open, is the stale instance updated by that commit, what do the Diagnostics show.
- [ ] **Step 4:** Delete the browser test file. Commit `spike: derived state after merges`.

### Task 5: Yjs server with Midas' access rules

**Files:**
- Create: `spikes/yjs/server.mjs`
- Test: `spikes/yjs/server.test.mjs`

**Interfaces:**
- Produces: `startServer({ roleOf(cookie, docName) -> 'editor' | 'viewer' | null, store: Map }) -> { url, close }`, Hocuspocus on the same HTTP server as a Fastify app.

- [ ] **Step 1: Write the failing tests:** `editor change reaches the other client`; `viewer receives but cannot write` (server state unchanged after a viewer edit); `no access is refused`; `state survives a restart` (reload from `store`).
- [ ] **Step 2:** `node --test server.test.mjs` — expected FAIL: `startServer` is not defined.
- [ ] **Step 3:** Implement `startServer`, using Hocuspocus authentication, read-only connection and load/store hooks.
- [ ] **Step 4:** `node --test` — expected PASS.
- [ ] **Step 5:** Commit `spike: Yjs server with access rules`.

### Task 6: Report and decision

**Files:**
- Create: `docs/superpowers/specs/2026-12-23-kolaborasi-hasil-uji.md`

- [ ] **Step 1:** Write, in Indonesian: the Task 3 table with pass/fail per threshold; each Task 2, 4, 5 result; the choice of one document per file or per page, and Hocuspocus or not; what stage 1 must add (at least: cycle repair, recompute after merge); and one verdict: continue with Yjs, continue with a named change to the design, or stop.
- [ ] **Step 2:** Commit `spike: report`. Ask the user to accept the verdict before planning stage 1.
