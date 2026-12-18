"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, type ApiRequestOptions } from "@/app/lib/api-client";
import type { TechnicianAuthResponse, TechnicianAuthUser } from "@/app/types/technician";

const ACCESS_KEY = "fixxer_technician_access";
const REFRESH_KEY = "fixxer_technician_refresh";
const USER_KEY = "fixxer_technician_user";

type TechnicianRequest = <T>(route: string, options?: ApiRequestOptions) => Promise<T>;
type TechnicianAuthValue = {
  user: TechnicianAuthUser | null;
  token: string | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<{ sent: boolean; devOtp?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<void>;
  request: TechnicianRequest;
  logout: () => Promise<void>;
};

const TechnicianAuthContext = createContext<TechnicianAuthValue | null>(null);

function clearStoredSession() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(ACCESS_KEY);
  window.sessionStorage.removeItem(REFRESH_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

export function TechnicianAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<TechnicianAuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshPromise = useRef<Promise<string> | null>(null);

  useEffect(() => {
    try {
      const access = window.sessionStorage.getItem(ACCESS_KEY);
      const savedUser = window.sessionStorage.getItem(USER_KEY);
      if (access && savedUser) {
        const parsed = JSON.parse(savedUser) as TechnicianAuthUser;
        if (parsed.role === "TECHNICIAN" && parsed.technician?.id) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the browser-only session from sessionStorage.
          setToken(access);
          setUser(parsed);
        } else clearStoredSession();
      } else if (access || savedUser) clearStoredSession();
    } catch {
      clearStoredSession();
    } finally {
      setLoading(false);
    }
  }, []);

  const sendOtp = useCallback((phone: string) =>
    apiFetch<{ sent: boolean; devOtp?: string }>("/v1/auth/send-otp", {
      method: "POST", body: { phone },
    }), []);

  const verifyOtp = useCallback(async (phone: string, otp: string) => {
    const result = await apiFetch<TechnicianAuthResponse>("/v1/auth/verify-otp", {
      method: "POST", body: { phone, otp },
    });
    if (result.user?.role !== "TECHNICIAN" || !result.user.technician?.id) {
      throw new Error("This phone number does not have a technician account.");
    }
    window.sessionStorage.setItem(ACCESS_KEY, result.accessToken);
    window.sessionStorage.setItem(REFRESH_KEY, result.refreshToken);
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(result.user));
    setToken(result.accessToken);
    setUser(result.user);
    router.replace("/technician");
  }, [router]);

  const expireSession = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
    router.replace("/technician/login?expired=1");
  }, [router]);

  const refreshAccessToken = useCallback((): Promise<string> => {
    if (refreshPromise.current) return refreshPromise.current;
    const refreshToken = window.sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return Promise.reject(new Error("Technician session expired"));
    refreshPromise.current = apiFetch<{ accessToken: string; refreshToken: string }>("/v1/auth/refresh", {
      method: "POST", body: { refreshToken },
    }).then((tokens) => {
      window.sessionStorage.setItem(ACCESS_KEY, tokens.accessToken);
      window.sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
      setToken(tokens.accessToken);
      return tokens.accessToken;
    }).finally(() => { refreshPromise.current = null; });
    return refreshPromise.current;
  }, []);

  const request = useCallback(async <T,>(route: string, options: ApiRequestOptions = {}): Promise<T> => {
    const currentToken = token || (typeof window !== "undefined" ? window.sessionStorage.getItem(ACCESS_KEY) : null);
    try {
      return await apiFetch<T>(route, { ...options, token: currentToken });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || route.includes("/auth/")) throw error;
      try {
        const freshToken = await refreshAccessToken();
        return await apiFetch<T>(route, { ...options, token: freshToken });
      } catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401 || retryError instanceof Error && retryError.message === "Technician session expired") {
          expireSession();
        }
        throw retryError;
      }
    }
  }, [token, refreshAccessToken, expireSession]);

  const logout = useCallback(async () => {
    const refreshToken = window.sessionStorage.getItem(REFRESH_KEY);
    clearStoredSession();
    setToken(null);
    setUser(null);
    if (refreshToken) {
      try { await apiFetch("/v1/auth/logout", { method: "POST", body: { refreshToken } }); } catch { /* Local logout remains authoritative. */ }
    }
    router.replace("/technician/login");
  }, [router]);

  const value = useMemo(() => ({ user, token, loading, sendOtp, verifyOtp, request, logout }), [user, token, loading, sendOtp, verifyOtp, request, logout]);
  return <TechnicianAuthContext.Provider value={value}>{children}</TechnicianAuthContext.Provider>;
}

export function useTechnicianAuth() {
  const value = useContext(TechnicianAuthContext);
  if (!value) throw new Error("useTechnicianAuth must be used within TechnicianAuthProvider");
  return value;
}
