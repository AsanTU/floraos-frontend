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

## Notes
The JWT is kept in `localStorage` for now; moving it to an httpOnly cookie is planned.
