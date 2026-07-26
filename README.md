# ostoul-ui

React extraction of the Ostoul Fleet Control prototype from `Ostoul.dc.html`.

## Scripts

```bash
npm install
npm run dev
npm run build
```

## Structure

```
src/
  app/           # OstoulProvider state, list/view models
  components/
    layout/      # AppShell, Sidebar, Topbar
    overlays/    # Command palette, drawers, toasts
    ui/          # Reusable primitives (Button, DataTable, …)
  data/          # Typed mock fleet data + nav
  lib/           # Icons, meta helpers, charts
  views/         # One screen per route/view
  styles/        # Design tokens
```

Original DC source (`Ostoul.dc.html`, `support.js`) is kept for reference.
