# Design system API

Another program (Modula) reads a published library to build from it. Read only, over HTTP.

Send an API token (Studio, API tokens; scope `read` is enough): `Authorization: Bearer mdt_…`. The token sees the libraries its user sees. There is no CORS: call it from a server, never from the browser.

| Path | Answer |
|---|---|
| `GET /api/design-system/libraries` | `libraries`: `id`, `name`, `packageName`, `seq`, `publishedAt` |
| `GET /api/design-system/libraries/:id` | `library`, `package` (`name`, `version`, `registry`), `components` (`name`, `group`, `description`, `props`, `examples`), `icons` |
| `GET …/:id/tokens` | variables by CSS name, first mode (`colorPrimary`, …) |
| `GET …/:id/tokens.css`, `…/:id/styles.css` | the package's stylesheets, themes included |

Every `:id` path takes `?seq=` for an older version (default: the latest). The React package itself installs from the registry:

```
@midas:registry=https://<midas>/api/registry/
//<midas>/api/registry/:_authToken=<token>
```

A prop is `{ name, type, values?, default?, ts? }`. The paths are unversioned while Modula is the only reader and nothing is released.

Code: `apps/server/src/routes/design-system.ts`.
