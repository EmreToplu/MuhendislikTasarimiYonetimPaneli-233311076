// Yönetici oturumu: giriş, çıkış, zorunlu şifre değişimi.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api/client";
import type { AdminInfo, LoginResponse } from "./api/types";

interface AuthCtx {
  admin: AdminInfo | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  changePassword: (current: string, next: string) => Promise<void>;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [loading, setLoading] = useState(!!getToken());

  const logout = () => { setToken(null); setAdmin(null); };

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api.get<AdminInfo>("/auth/me").then(setAdmin).catch(logout).finally(() => setLoading(false));
  }, []);

  const apply = (r: LoginResponse) => { setToken(r.token); setAdmin(r.admin); };
  const login = async (username: string, password: string) => apply(await api.post<LoginResponse>("/auth/login", { username, password }));
  const changePassword = async (currentPassword: string, newPassword: string) =>
    apply(await api.post<LoginResponse>("/auth/change-password", { currentPassword, newPassword }));

  return <Ctx.Provider value={{ admin, loading, login, logout, changePassword }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AuthProvider eksik");
  return c;
}
