# Fase 6 — Sistem MCP seperti Bleed & CLI Headless

> **Goal:** Bring Midas MCP to parity with Bleed MCP (timed permissions, granular Read/Comment/Edit + page/frame/layer scope, numbered layer previews, one-click `agentTurn` undo grouping, full tool registry covering design/layout/Variables/Behavior/photo/LUT/shaders/comments) and ship the local `midas` CLI (`midas mcp` & `midas --file design.midas render -o out.png`).

## Architecture

1. **`crates/midas-mcp`** — Pure Rust MCP server core (reusable by `midas-cli` and `midas-wasm`):
   - `permissions.rs`: Timed session tokens (`15m`, `1h`, `4h` default, `24h`), instant revoke, `AccessLevel` (`Read`, `Comment`, `Edit`), `ResourceScope` (`page_ids`, `frame_ids`, `layer_ids` allowlists).
   - `preview.rs`: Numbered layer previews (`build_numbered_preview`) assigning deterministic 1-based visual index badges (`#1`, `#2`, ...) mapped to layer IDs, bounds, type, and name so AI agents reference elements unambiguously.
   - `turn.rs`: `AgentTurnTracker` grouping all mutations of a single AI turn under one `agentTurn` label/id for one-click undo rollback.
   - `tools.rs`: Full MCP tool registry (`TOOLS`) covering design/layout, Variables, Behavior props/slots, photo adjustments/3D LUTs, live shaders, comments, and numbered preview.
   - `server.rs`: JSON-RPC 2.0 MCP protocol dispatcher (`initialize`, `tools/list`, `tools/call`, `notifications/initialized`) enforcing session auth, expiry, access level, scope checks, and `agentTurn` wrapping.
   - `lib.rs`: Public API + comprehensive unit tests.

2. **`crates/midas-cli`** — Binary `midas`:
   - `midas mcp [--file <design.midas>] [--duration 4h] [--access edit]` — stdio JSON-RPC 2.0 MCP server bound to a `.midas` document file.
   - `midas --file <design.midas> render -o <out.png> [--page <id>] [--scale <n>]` — headless software rasterizer rendering the scene from `midas-render::scene::build_scene` into a valid PNG file (pure Rust, zero external image/zlib crate needed — standard stored deflate + CRC32 + Adler32 PNG encoder).

3. **WASM & Studio Integration**:
   - `crates/midas-wasm/src/lib.rs`: `McpSessionHandle` (`create`, `status`, `revoke`, `check`, `list_tools`, `numbered_preview`, `begin_turn`, `commit_turn`, `last_turn`, `handle_rpc`).
   - `packages/builder-core/src/core/index.js`: `createMcpSession`, `mcpTools`, `buildNumberedPreview`.
   - `apps/studio/src/engine/midas.js`: `window.midas.mcp` exposing session management, numbered layer previews, and one-click `undoAgentTurn()` rolling back the grouped `agentTurn` transaction.
   - `apps/studio/test/fase6Mcp.test.js`: End-to-end Node tests over the compiled WASM bridge.

## Verification

- `cargo test -p midas-mcp -p midas-cli --release`
- `npm run build:core`
- `node --test apps/studio/test/fase6Mcp.test.js`
- `npm run build --workspace @midas/studio`
- `graphify update .`
