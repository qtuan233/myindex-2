/**
 * POST /api/auth/login —— 密码登录
 *
 * Body: { email: string, password: string }
 * 成功 → 签发 JWT cookie，返回用户信息
 * 失败 → 返回 { error: string }
 */

import { NextResponse } from "next/server";
import { readJSON } from "@/lib/storage";
import { setAuthCookie, verifyPassword } from "@/lib/auth-local";
import type { LocalUser } from "@/types/config";

/** 带密码哈希的完整用户记录（仅服务端使用） */
interface UserRecord extends LocalUser {
  password_hash: string;
}

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    // 参数校验
    if (!email || !password) {
      return NextResponse.json({ error: "邮箱和密码不能为空" }, { status: 400 });
    }

    // 查找用户
    const users = await readJSON<UserRecord[]>("users.json");
    const user = users.find((u) => u.email === email);
    if (!user) {
      return NextResponse.json({ error: "邮箱或密码错误" }, { status: 401 });
    }

    // 验证密码
    const valid = await verifyPassword(password, user.password_hash || "");
    if (!valid) {
      return NextResponse.json({ error: "邮箱或密码错误" }, { status: 401 });
    }

    // 签发 cookie
    await setAuthCookie(user.id);

    // 返回用户信息（不含密码哈希）
    const { password_hash: _, ...safeUser } = user;
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error("[login] 错误:", err);
    return NextResponse.json({ error: "登录失败，请稍后重试" }, { status: 500 });
  }
}
