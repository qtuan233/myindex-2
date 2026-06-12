/**
 * AuthProvider —— 本地认证上下文
 *
 * 提供：
 * - user: 当前登录用户（LocalUser | null）
 * - isLoggedIn: 是否已登录
 * - login / signup / logout: 认证方法
 *
 * 使用 JWT cookie + API 路由实现本地认证。
 * useAuth() hook 接口保持不变，所有消费组件无需修改。
 */

"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { LocalUser } from "@/types/config";

/* ---- Context ---- */

export interface AuthContextValue {
  user: LocalUser | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (email: string, password: string, _redirectTo?: string, username?: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoggedIn: false,
  login: async () => ({ error: "未初始化" }),
  signup: async () => ({ error: "未初始化" }),
  logout: async () => {},
  loading: true,
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

/* ---- Provider ---- */

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  // 初始化：从 cookie 恢复会话
  useEffect(() => {
    let cancelled = false;

    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: { user: LocalUser | null }) => {
        if (!cancelled) {
          setUser(data.user);
        }
      })
      .catch((err) => {
        console.warn("[AuthProvider] 会话恢复失败:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- 登录 ---- */
  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: LocalUser;
        error?: string;
      };

      if (data.error) return { error: data.error };
      if (data.user) {
        setUser(data.user);
        return {};
      }
      return { error: "登录失败" };
    } catch {
      return { error: "网络错误，请稍后重试" };
    }
  }, []);

  /* ---- 注册 ---- */
  const signup = useCallback(
    async (email: string, password: string, username?: string) => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            username: username || email.split("@")[0],
          }),
        });
        const data = (await res.json()) as {
          user?: LocalUser;
          error?: string;
        };

        if (data.error) return { error: data.error };
        if (data.user) {
          setUser(data.user);
          return {};
        }
        return { error: "注册失败" };
      } catch {
        return { error: "网络错误，请稍后重试" };
      }
    },
    []
  );

  /* ---- 登出 ---- */
  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 即使 API 调用失败也清除本地状态
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        login,
        signup,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
