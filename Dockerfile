# Midas (server + Studio) as one image: the Fastify server also serves the built Studio, so a single free web
# service is enough (plus an external Postgres and an S3-compatible bucket). See docs/deploy-gratis.md.
# The Rust core (crates/) as WASM. Node is only there to run scripts/build-core.mjs.
FROM rust:1.97 AS core
WORKDIR /app
# binaryen gives wasm-opt, which wasm-pack would else download from GitHub during the build.
RUN apt-get update && apt-get install -y --no-install-recommends binaryen && rm -rf /var/lib/apt/lists/* \
    && rustup target add wasm32-unknown-unknown && cargo install wasm-pack --version 0.15.2 --locked
COPY --from=node:26-slim /usr/local/bin/node /usr/local/bin/node
# src-tauri is a member of the Cargo workspace, so cargo needs it to load the workspace.
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates
COPY src-tauri ./src-tauri
COPY scripts/build-core.mjs ./scripts/
RUN node scripts/build-core.mjs --force

FROM node:26-slim AS build
WORKDIR /app
COPY . .
COPY --from=core /app/packages/builder-core/src/core/pkg ./packages/builder-core/src/core/pkg
RUN npm ci --no-audit --no-fund
RUN npm run build --workspace @midas/studio && npm run build --workspace @midas/server
# Keep only what the server needs at runtime.
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 AUTO_MIGRATE=true COOKIE_SECURE=true
COPY --from=build /app/node_modules ./node_modules
# The server builds React packages from library versions with @midas/builder-core (a workspace link in node_modules).
COPY --from=build /app/packages/builder-core ./packages/builder-core
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/apps/server/drizzle ./apps/server/drizzle
COPY --from=build /app/apps/studio/dist ./apps/studio/dist
EXPOSE 4000
CMD ["node", "apps/server/dist/index.js"]
