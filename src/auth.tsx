import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api";
import type { Me, Role } from "./types";

interface AuthCtx {
  me: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (body: Record<string, string>) => Promise<void>;
  logout: () => void;
  can: (...roles: Role[]) => boolean;
  /** owner/manager: the only roles the API sends cost prices, unit costs and staff data to (florist/courier get null). */
  seesCosts: boolean;
}
const MANAGEMENT: Role[] = ["owner", "manager"];
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = () => { setToken(null); setMe(null); };
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (getToken()) api.get<Me>("/auth/me").then(setMe).catch(logout).finally(() => setLoading(false));
  }, []);

  const accept = (r: { access_token: string; user: Me }) => { setToken(r.access_token); setMe(r.user); };
  return (
    <Ctx.Provider
      value={{
        me, loading, logout,
        login: async (email, password) => accept(await api.post("/auth/login", { email, password })),
        register: async (body) => accept(await api.post("/auth/register", body)),
        can: (...roles) => !!me && roles.includes(me.role),
        seesCosts: !!me && MANAGEMENT.includes(me.role),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
