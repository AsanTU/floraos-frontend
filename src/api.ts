import { API_BASE as BASE } from "./apiBase";

const TOKEN_KEY = "floraos_token";

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
};

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

type Params = Record<string, string | number | boolean | undefined | null>;
const qs = (p?: Params) => {
  const u = new URLSearchParams();
  Object.entries(p ?? {}).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && u.set(k, String(v)));
  const s = u.toString();
  return s ? `?${s}` : "";
};

function errorMessage(body: any, status: number): string {
  const d = body?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e) => `${(e.loc ?? []).slice(1).join(".")}: ${e.msg}`).join("; ");
  return status >= 500 ? "Ошибка сервера. Попробуйте позже." : `Ошибка ${status}`;
}

async function request(path: string, method: string, body?: unknown, params?: Params): Promise<Response> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(BASE + path + qs(params), {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Нет соединения с сервером");
  }
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, errorMessage(await res.json().catch(() => null), res.status));
  return res;
}

export const api = {
  get: async <T,>(path: string, params?: Params) => (await request(path, "GET", undefined, params)).json() as Promise<T>,
  post: async <T,>(path: string, body?: unknown) => (await request(path, "POST", body ?? {})).json() as Promise<T>,
  patch: async <T,>(path: string, body: unknown) => (await request(path, "PATCH", body)).json() as Promise<T>,
  del: async (path: string) => { await request(path, "DELETE"); },
  download: async (path: string, filename: string, params?: Params) => {
    const blob = await (await request(path, "GET", undefined, params)).blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};
