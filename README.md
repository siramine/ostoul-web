# ostoul-ui

React Fleet Control UI for Ostoul. Loads fleet data from **ostoul-api** only — no mock fallbacks. Failures show as toast errors.

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173 — proxies /api → localhost:8080
npm test
npm run build
```

## API wiring

A fresh browser shows the login form. Sign in with a local seed user after `make seed` in `ostoul-api` — e.g. `dispatcher@atlas-transport.ma` / `password` (or any auth user). Production uses `make bootstrap` instead of seed passwords. Session JWT is stored in `localStorage` and restored via `/auth/me` on reload; logout clears it. After auth, the app fetches vehicles, positions, alerts, trips, devices, geofences, and overview stats. Positions and alerts refresh every 8s while connected.

If bootstrap or refresh fails, you get a danger toast and empty screens (not demo data).

1. Start API (+ Postgres): from `ostoul-api`, `make compose-up` or `make run-api`
2. Seed demo rows: `make seed` in `ostoul-api`
3. Run this UI: `npm run dev`

Optional: set `VITE_API_BASE` (default `/api/v1` in dev). **Production builds** require `VITE_API_BASE`, `VITE_API_BASE_URL`, and either `VITE_MAP_STYLE_URL` (commercial/self-hosted tiles) or `VITE_ALLOW_DEFAULT_MAP_TILES=true` (OpenFreeMap break-glass). Optional `VITE_SENTRY_DSN` for error monitoring.

```bash
# Example production image build
docker build \
  --build-arg VITE_API_BASE=/api/v1 \
  --build-arg VITE_API_BASE_URL=https://fleet.example.com/api/v1 \
  --build-arg VITE_MAP_STYLE_URL=https://tiles.example.com/styles/bright \
  -t ostoul-web .
```

Roadmap and API contracts: **[ostoul-api/docs/README.md](../ostoul-api/docs/README.md)** (start here). Iteration ledger: [`roadmap.md`](../ostoul-api/docs/roadmap.md). Forward priority: [`competitive-implementation-plan.md`](../ostoul-api/docs/competitive-implementation-plan.md).

## Structure

```
src/
  app/           # OstoulProvider state, list/view models, API bootstrap
  components/
    layout/      # AppShell, Sidebar, Topbar
    overlays/    # Command palette, drawers, toasts
    ui/          # Reusable primitives (Button, DataTable, …)
  data/          # Typed nav + residual prototype screens without API yet
  lib/api/       # HTTP client + mappers
  lib/           # Icons, meta helpers, charts
  views/         # One screen per route/view
  styles/        # Design tokens
```

Original DC source (`Ostoul.dc.html`, `support.js`) is kept for reference.
