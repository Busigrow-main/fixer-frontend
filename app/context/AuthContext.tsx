"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import Cookies from "js-cookie";
import { API_URL as API_ROOT } from "@/app/config";

interface User {
  _id: string;
  phone?: string;
  fullName?: string;
  email?: string;
  role: string;
  staffRoles?: string[];
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  /** Switch to a new token, for example after a password change. */
  replaceToken: (token: string) => Promise<unknown>;
  /** Phone-only sign-in; returns JWT for immediate API calls. */
  continueWithPhone: (phone: string, fullName?: string) => Promise<string>;
  /** Google Identity Services ID token → Fixxer JWT. Phone is saved later from the booking form. */
  continueWithGoogle: (idToken: string) => Promise<string>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = `${API_ROOT}/auth`;

  useEffect(() => {
    const savedToken = Cookies.get("fixxer_token");
    if (savedToken) {
      setToken(savedToken);
      fetchUser(savedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async (authToken: string) => {
    try {
      const res = await fetch(`${API_URL}/me`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      } else {
        // Token might be invalid
        logout();
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
    } finally {
      setLoading(false);
    }
  };

  const persistSession = async (access_token: string) => {
    Cookies.set("fixxer_token", access_token, { expires: 7 });
    setToken(access_token);
    await fetchUser(access_token);
    return access_token;
  };

  const login = async (phone: string, password: string) => {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Login failed");
    }

    const { access_token } = await res.json();
    await persistSession(access_token);
  };

  const continueWithPhone = async (phone: string, fullName?: string) => {
    const res = await fetch(`${API_URL}/quick-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, fullName: fullName?.trim() || undefined }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        typeof err.message === "string"
          ? err.message
          : "Could not sign in with this phone number",
      );
    }

    const { access_token } = await res.json();
    return persistSession(access_token);
  };

  const continueWithGoogle = async (idToken: string) => {
    const res = await fetch(`${API_URL}/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const body = err && typeof err.message === "object" ? err.message : err;
      const message =
        typeof body?.message === "string"
          ? body.message
          : typeof err.message === "string"
            ? err.message
            : "Google sign-in failed";
      throw new Error(message);
    }

    const { access_token } = await res.json();
    return persistSession(access_token);
  };

  const register = async (data: any) => {
    const res = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Registration failed");
    }

    const { access_token } = await res.json();
    await persistSession(access_token);
  };

  const logout = () => {
    Cookies.remove("fixxer_token");
    setUser(null);
    setToken(null);
    setLoading(false);
  };

  const refreshUser = async () => {
    if (token) await fetchUser(token);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        replaceToken: persistSession,
        continueWithPhone,
        continueWithGoogle,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
