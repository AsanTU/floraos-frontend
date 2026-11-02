/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin (or full base) baked in at build time; empty = same-origin "/api/v1" (dev proxy). */
  readonly VITE_API_BASE_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
