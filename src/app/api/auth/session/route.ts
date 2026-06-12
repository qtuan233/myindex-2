/**
 * GET /api/auth/session —— 恢复会话
 *
 * 从 JWT cookie 解析当前用户，返回用户信息。
 * 未登录 → 返回 { user: null }。
 * 从 JWT cookie 恢复用户会话。
 */

import { NextResponse } from "next/server";
import { readJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import type { LocalUser } from "@/types/config";

interface UserRecord extends LocalUser {
  password_hash: string;
}

export async function GET() {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ user: null });
    }

    // 查找用户
    const users = await readJSON<UserRecord[]>("users.json");
    const user = users.find((u) => u.id === auth.userId);

    if (!user) {
      return NextResponse.json({ user: null });
    }

    // 返回不含密码哈希的用户信息
    const { password_hash: _, ...safeUser } = user;
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error("[session] 错误:", err);
    return NextResponse.json({ user: null });
  }
}
