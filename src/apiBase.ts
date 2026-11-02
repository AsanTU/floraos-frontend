// The API base URL is fixed at BUILD time (Vite inlines import.meta.env.VITE_*).
//  - unset/empty: "/api/v1", same origin; the dev server (vite.config.ts) proxies /api to :8000.
//  - set, e.g. VITE_API_BASE_URL=https://floraos-panel-api.onrender.com: cross-origin API; "/api/v1" is
//    appended unless the value already ends with it. The backend must list this site's origin in CORS_ORIGINS.
const API_PREFIX = "/api/v1";

export function resolveApiBase(raw: string | undefined): string {
  const v = (raw ?? "").trim().replace(/\/+$/, "");
  if (!v) return API_PREFIX;
  return v.endsWith(API_PREFIX) ? v : v + API_PREFIX;
}

export const API_BASE = resolveApiBase(import.meta.env.VITE_API_BASE_URL);
