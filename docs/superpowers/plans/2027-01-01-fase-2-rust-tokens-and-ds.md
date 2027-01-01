# Fase 2 — Variables, Tokens & Behavior Engine di Rust

Status: **Done (2027-01-01)**

## Scope & Hasil
1. **Profile & Live Token Store**
   - `Cargo.toml`: ditambahkan `[profile.release.package.midas-core]` dengan `opt-level = 3`.
   - `crates/midas-core/src/tokens.rs`: diekspos `variable_value_by_id`, `typography_by_id` (via `typography_style` tanpa duplikasi), `shadow_css`, `effects_css`, `drop_shadows_css`.
   - `crates/midas-wasm/src/lib.rs`: diekspos live `DocumentHandle` methods (`variable_value`, `typography_of`, `resolve_tokens`, `token_value`) yang membaca `self.history.editor().store()` secara langsung (terbarui lewat command diff, tanpa reload) + fungsi standalone (`shadow_css`, `effects_css`, `drop_shadows_css`, `variable_value_json`, `typography_of_json`, `resolve_tokens_json`).
2. **JS Token Helpers → Rust Core**
   - `packages/builder-core/src/geometry/format.js`: `shadowCss` delegasi ke `coreShadowCss`.
   - `packages/builder-core/src/behavior-engine/variable-value.js`: `variableValue` delegasi ke `coreVariableValue`.
   - `packages/builder-core/src/behavior-engine/typography.js`: `typographyOf` delegasi ke `coreTypographyOf`.
   - `packages/builder-core/src/behavior-engine/tokens.js`: `resolveTokens` delegasi ke `coreResolveTokens`, `semanticRootCss` memakai `coreEffectsCss`, dan duplikasi `formatOf` / `effectsCss` / `dropShadowsCss` dihapus.
3. **Pure JSON Template Registry**
   - `scripts/build-templates-json.mjs`: mengekspor seluruh 112 template `BUILT_IN_TEMPLATES` ke `packages/builder-core/src/templates/registry.json` (704.2 kB, JSON murni, menolak fungsi).
4. **Rust Design System Planner & Diagnostics**
   - `crates/midas-core/src/design_system.rs`: `template_dependencies`, `order_templates`, `masters_by_template`, `plan_design_system`, `diagnose_document` (memeriksa binding variabel — aturan **NO Local Styles**), `template_anatomy_ids`.
   - Diekspos ke WASM via `DocumentHandle::plan_design_system` & `DocumentHandle::diagnose_document`.
