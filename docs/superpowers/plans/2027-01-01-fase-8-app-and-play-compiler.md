# Fase 8 — Full Rust UI (`egui` Shell State) & Incremental Play Compiler

> **Goal:** Deliver `crates/midas-app` with the complete Rust panel/window shell state (`Layers`, `Design`, `Behavior`, `Prototype`, `Variables`, `Assets`, `ShaderEditor`, `PhotoAdjustments`, `Inspect`, menus, pickers, floating windows), desktop backend config (`Tauri`/`eframe`), and the **Incremental Play Compiler** emitting minimal `PlayPatch` diffs instead of rebuilding the entire DOM tree.

## Verification

- `cargo test -p midas-app --release`
- `npm run build:core`
- `node --test apps/studio/test/fase8App.test.js`
- `npm run build --workspace @midas/studio`
- `graphify update .`
