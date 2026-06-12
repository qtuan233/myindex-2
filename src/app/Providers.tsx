/**
 * Providers —— 客户端 Provider 包装器
 *
 * 在 layout.tsx（服务端组件）中包裹 children，
 * 提供 Auth 上下文。
 */

"use client";

import { AuthProvider } from "@/components/auth/AuthProvider";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
