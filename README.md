# FloraOS Frontend

Admin panel UI for FloraOS — an operating system for flower shops. Vite + React + TypeScript.
Backend: [floraos-backend](https://github.com/AsanTU/floraos-backend) (must be running on port 8000).

## Run locally
```bash
npm install
npm run dev      # http://127.0.0.1:5173 — proxies /api to http://127.0.0.1:8000
npm run build    # type-check + production build
```
Demo login (after seeding the backend): `demo@floraos.kg` / `demo12345`.

## Pages
Dashboard, Orders (create, status flow, payments), Inventory (stock, arrivals, write-offs, movement history), Finance (P&L, expenses, CSV export), Customers, Staff, Audit log. Navigation is role-aware (owner, manager, florist, courier).

## Configuration (build time)
`VITE_API_BASE_URL` is the API location baked into the bundle when you run `npm run build`.
- Unset (dev, default): `/api/v1` on the same origin; `npm run dev` proxies it to `127.0.0.1:8000`.
- Production: the backend origin, e.g. `https://floraos-panel-api.onrender.com` (`/api/v1` is appended if missing). The API is then a different origin, so the backend `CORS_ORIGINS` must list this site's exact origin. Use `https`: an `https` page cannot call an `http` API (mixed content).
- Changing it needs a rebuild; it is not read at run time. Never put secrets in `VITE_*` variables: they end up in the public JavaScript.
- Auth works cross-origin because it uses a bearer token in `localStorage` sent as the `Authorization` header; no cookies and no `credentials: "include"` are used.

## Deploying on Render
`render.yaml` defines a static site (`npm ci && npm run build`, publish `dist`, rewrite `/* -> /index.html`). Guide: `docs/render-deploy-guide.md` in the FloraOS workspace.

## Notes
The JWT is kept in `localStorage` for now; moving it to an httpOnly cookie is planned.
