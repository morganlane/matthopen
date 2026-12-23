# Webstudio integration

This project now includes the upstream Webstudio open-source monorepo under `webstudio/` (AGPL-3.0-or-later). The former Matt Hopen custom editor remains under `admin/` for reference; `/admin/` is not the new builder.

## Run the real Webstudio builder locally

Requirements: Node 22, pnpm 9.14.4, Docker Compose, and a database service. From this repository root:

```sh
npm run webstudio:install
npm run webstudio:dev
```

The upstream app starts on port 5176 and uses its local Postgres/PostgREST services. Its built-in development login is enabled by upstream `.env` only for local development.

The old site's `site.json` is a custom schema and is not a native Webstudio project bundle. Upstream Webstudio CLI import accepts a synced Webstudio project bundle, so it will not directly convert the current Matt Hopen model. A project conversion is still required before Matt Hopen can be loaded as a native Webstudio project. Preserve the existing public Matt Hopen site until that conversion is complete.

## Host deployment

The current GitHub Pages site is static and cannot run the Webstudio server/database. Deploy the upstream builder app to a Node 22-capable host with Postgres/PostgREST, auth, secrets, and asset storage configured. Do not expose the development login or `AUTH_SECRET` publicly.

## Upstream source

Source is pinned to upstream commit `1826be0193e96225e8c36cfcd3cba1d556573118` as a Git submodule and licensed under AGPL-3.0-or-later. See `webstudio/LICENSE` and upstream README.
