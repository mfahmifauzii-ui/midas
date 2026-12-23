# Kolaborasi tahap 1, gerbang: rencana uji

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuktikan bahwa memuat page sesuai kebutuhan bisa dipakai, sebelum sinkron langsung dibangun.

**Architecture:** Uji sekali pakai di `spikes/yjs/`. Fungsi Studio yang asli dijalankan di Node lewat `apps/studio/test/helpers/studioReplay.js` (sudah ada): ia membuat Design System penuh, lalu menjalankan `syncComponents` pada sebagian page saja. Yang diuji: page yang dibuka **ditambah page yang berisi master yang dipakainya**.

**Tech Stack:** Node `node:test`, Yjs 13, `@midas/builder-core`. Tanpa browser, tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-23-kolaborasi-design.md` (bagian "Gerbang tahap 1").

## Global Constraints

- Tidak ada perubahan di `apps/` atau `packages/`. Hanya `spikes/yjs/` dan `docs/superpowers/`.
- Kerja di `.superpowers/worktrees/spike-yjs` (branch `spike/yjs`). Tidak di-merge dan tidak di-push.
- Jalankan `npm ci` di root worktree dulu, supaya `@midas/builder-core` yang dipakai adalah kode branch ini, bukan folder `D:\MIDAS` yang berisi perubahan sesi lain.
- Batas memori: page terbesar dari file nyata, beserta page master-nya, di bawah 50 MB.
- Uji yang gagal adalah hasil: dicatat, bukan diakali.

## Gerbang dan batas lulus

| Gerbang | Lulus bila |
|---|---|
| G1 Sinkron komponen dengan page belum dimuat | hasil di page yang dibuka sama persis dengan hasil saat semua page dimuat, **dan** memori di bawah 50 MB |
| G2 Perubahan master sampai ke page yang dimuat belakangan | sama persis, dan pemeriksaan saat memuat tidak menolak page itu |
| G3 Undo satu aksi di dua dokumen | satu undo membatalkan keduanya, perubahan orang lain tetap |
| G4 Pindah layer antar page | tidak diuji: di kode Studio tidak ditemukan perintahnya (hanya cut lalu paste, sudah dua aksi) |

## Review Focus

- Master di dalam master (mis. Table berisi Row berisi Cell) yang berada di page lain: closure harus ikut berantai.
- Master benar-benar terhapus, berbeda dari master yang page-nya belum dimuat: tidak boleh disamakan.
- Uji yang "lulus" karena tidak ada yang berubah: tiap kasus harus membuktikan dulu bahwa kontrolnya berubah.
- Page library yang di-mount (`isLibraryPage`) tidak dihitung sebagai page file.
- Undo sesudah aksi yang hanya menyentuh satu dokumen tidak boleh membatalkan aksi lama di dokumen lain.

---

### Task 1: Page sebagian, dan sinkron komponennya (G1)

**Files:**
- Create: `spikes/yjs/pages.mjs`
- Test: `spikes/yjs/pages.test.mjs`

**Interfaces:**
- Consumes: `studioReplay()` dari `apps/studio/test/helpers/studioReplay.js`; urutan `generate()` seperti di `apps/studio/test/designSystemReplay.test.js`.
- Produces:
  - `fullFile(): data`: page `p1` kosong dan page `ds` berisi semua master.
  - `placeOn(data, instanceId, pageId): string`: salin satu instance demo (beserta isinya, id baru) ke page lain.
  - `masterPagesOf(data, pageId): Set<string>`: page yang berisi master (`sourceId`) dari layer di `pageId`, berantai.
  - `syncOn(data, pageIds, activePageId, activeOnly = true): data`: jalankan `syncComponents(activeOnly)` pada dokumen yang hanya berisi `pageIds`; hasilnya berisi page itu saja.
  - `shape(data, pageId, rootId)`: pohon tanpa `id`, `parentId`, `version`, untuk dibandingkan.

- [ ] **Step 1: Tulis uji yang gagal**

```js
test('every template: the open page syncs the same with only its master pages', () => {
    const full = fullFile(), roots = demoInstances(full).map(id => placeOn(full, id, 'p1'));
    const want = syncOn(full, ['p1', 'ds'], 'p1');
    const some = [...masterPagesOf(full, 'p1'), 'p1'];
    const got = syncOn({ ...full, pages: full.pages.concat(unused()) }, some, 'p1');
    for (const id of roots) assert.deepStrictEqual(shape(got, 'p1', id), shape(want, 'p1', id));
    assert.strictEqual(behaviorProblem(got, { partial: true }), null);
});

test('control: without the master page the instances are detached', () => {
    const full = fullFile(), id = placeOn(full, demoInstances(full)[0], 'p1');
    const got = syncOn(full, ['p1'], 'p1');
    assert.strictEqual(node(got, 'p1', id).sourceId, undefined);
});
```

`demoInstances`, `unused` (satu page berisi satu rect) dan `node` adalah pembantu di berkas uji.

- [ ] **Step 2:** Run: `node --test pages.test.mjs`. Expected: FAIL, `pages.mjs` tidak ada.
- [ ] **Step 3:** Tulis `pages.mjs` sesuai Interfaces.
- [ ] **Step 4:** Run: `node --test pages.test.mjs`. Expected: PASS. Bila uji pertama gagal, catat template mana yang berbeda; itu hasil G1.
- [ ] **Step 5:** Commit `spike: component sync with only the master pages loaded`.

### Task 2: Memori page beserta master-nya (G1)

**Files:**
- Create: `spikes/yjs/closure.mjs`

**Interfaces:**
- Consumes: `masterPagesOf` (Task 1); `toY` dari `mirror.mjs`; pemadatan seperti di `lean.mjs`.
- Produces: tabel di stdout: per page `scripts/ant-design/Ant Design.midas`: jumlah page yang dimuat, layer, MB heap.

- [ ] **Step 1:** Tulis `closure.mjs` (ukur heap dengan `--expose-gc`, cara yang sama dengan `measure.mjs`).
- [ ] **Step 2:** Run: `node --expose-gc closure.mjs`. Expected: satu baris per page dan satu baris `max: <MB>`.
- [ ] **Step 3:** Commit `spike: memory of a page with its master pages`, dengan angka maksimum di pesan commit. Di atas 50 MB berarti G1 gagal.

### Task 3: Master diubah saat page lain belum dimuat (G2)

**Files:**
- Modify: `spikes/yjs/pages.test.mjs`

**Interfaces:**
- Consumes: semua dari Task 1; `assertPagesBehavior` dari `@midas/builder-core`.

- [ ] **Step 1: Tulis uji**

Susunan tiap kasus: instance Button di page `p2`; `p2` belum dimuat; master diubah di `ds`; sesudah itu `p2` dimuat.

```js
for (const [name, change] of Object.entries(masterChanges)) test(`a master change reaches a page loaded later: ${name}`, (t) => {
    const { before, changed, id } = scenario(change);      // changed: the master is edited, p2 is still stale
    // Control: what Studio does today with every page loaded, one pass over all pages.
    const control = syncOn(changed, ['ds', 'p2'], 'ds', false);
    assert.notDeepStrictEqual(shape(control, 'p2', id), shape(before, 'p2', id)); // the change does reach an instance
    // Subject: the master's tab syncs without p2; p2 arrives later.
    const alone = syncOn(changed, ['ds'], 'ds');
    const later = { ...alone, pages: alone.pages.concat(changed.pages.filter(p => p.id === 'p2')) };
    assert.doesNotThrow(() => assertPagesBehavior(later, ['p2'])); // fillPage checks before it syncs
    assert.deepStrictEqual(shape(syncOn(later, ['ds', 'p2'], 'p2'), 'p2', id), shape(control, 'p2', id));
});
```

`masterChanges`: (a) layer biasa ditambahkan ke master, (b) `opacity` satu layer master, (c) satu layer terikat master dihapus. Kalau kontrol tidak berubah untuk suatu properti, ganti properti itu dan catat.

- [ ] **Step 2:** Run: `node --test pages.test.mjs`. Catat tiap kasus lulus atau gagal; kegagalan adalah hasil G2.
- [ ] **Step 3:** Commit `spike: master change against a page loaded later`.

### Task 4: Undo satu aksi di dua dokumen (G3)

**Files:**
- Create: `spikes/yjs/group-undo.mjs`
- Test: `spikes/yjs/group-undo.test.mjs`

**Interfaces:**
- Consumes: `LOCAL`, `fork`, `sync` dari `ops.mjs`.
- Produces: `groupUndo(docs: Y.Doc[]): { act(fn: () => void): void, undo(): boolean, redo(): boolean }`. Satu `UndoManager` per dokumen (`captureTimeout: Infinity`, `stopCapturing()` di akhir `act`); tumpukan sendiri mencatat dokumen mana yang disentuh tiap aksi.

- [ ] **Step 1: Tulis uji yang gagal**, masing-masing pada `page` dan `file`:
  - `one undo reverts both documents`
  - `redo restores both`
  - `an action on one document does not undo an older one on the other`
  - `a remote change survives the undo`
  - `two writes in one act are one step`
- [ ] **Step 2:** Run: `node --test group-undo.test.mjs`. Expected: FAIL, modul tidak ada.
- [ ] **Step 3:** Tulis `group-undo.mjs`.
- [ ] **Step 4:** Run lagi. Expected: 5 pass.
- [ ] **Step 5:** Commit `spike: one undo step over two documents`.

### Task 5: Vonis gerbang

**Files:**
- Modify: `docs/superpowers/specs/2026-12-23-kolaborasi-hasil-uji.md`

- [ ] **Step 1:** Tambahkan bagian "Gerbang tahap 1": tabel G1 sampai G4 lulus atau gagal, angka memori, dan satu vonis: lanjut ke rencana sinkron langsung / lanjut dengan perubahan yang disebut / kembali ke desain. Tulis juga yang belum diuji (browser, server yang menyimpan per page, page library).
- [ ] **Step 2:** Commit `spike: stage 1 gate verdict`, lalu minta user menerima vonisnya.
