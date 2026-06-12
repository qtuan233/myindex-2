/**
 * POST /api/auth/register —— 注册新用户
 *
 * Body: { email: string, password: string, username: string }
 * 成功 → 写入 users.json，签发 JWT cookie，返回用户信息
 * 失败 → 返回 { error: string }
 */

import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { setAuthCookie, hashPassword } from "@/lib/auth-local";
import type { LocalUser } from "@/types/config";

/** 带密码哈希的完整用户记录 */
interface UserRecord extends LocalUser {
  password_hash: string;
}

export async function POST(request: Request) {
  try {
    const { email, password, username } = (await request.json()) as {
      email?: string;
      password?: string;
      username?: string;
    };

    // 参数校验
    if (!email || !password || !username) {
      return NextResponse.json(
        { error: "邮箱、密码和用户名不能为空" },
        { status: 400 }
      );
    }

    // 邮箱格式
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "邮箱格式不正确" }, { status: 400 });
    }

    // 用户名格式：2-30 字符，中文/字母/数字/下划线，不能纯数字
    if (username.length < 2 || username.length > 30) {
      return NextResponse.json(
        { error: "用户名需要 2-30 个字符" },
        { status: 400 }
      );
    }
    if (!/^[\w一-鿿]+$/.test(username)) {
      return NextResponse.json(
        { error: "用户名只能包含中文、字母、数字和下划线" },
        { status: 400 }
      );
    }
    if (/^\d+$/.test(username)) {
      return NextResponse.json(
        { error: "用户名不能是纯数字" },
        { status: 400 }
      );
    }

    // 密码长度
    if (password.length < 8) {
      return NextResponse.json(
        { error: "密码至少需要 8 个字符" },
        { status: 400 }
      );
    }

    // 读取现有用户
    const users = await readJSON<UserRecord[]>("users.json");

    // 检查邮箱是否已注册
    if (users.some((u) => u.email === email)) {
      return NextResponse.json(
        { error: "该邮箱已被注册" },
        { status: 409 }
      );
    }

    // 创建用户
    const passwordHash = await hashPassword(password);
    // 生成用户 ID（简单递增：local-user-001, 002, ...）
    const maxNum = users.reduce((max, u) => {
      const match = u.id.match(/^local-user-(\d+)$/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);
    const newId = `local-user-${String(maxNum + 1).padStart(3, "0")}`;

    const newUser: UserRecord = {
      id: newId,
      email,
      username,
      password_hash: passwordHash,
      avatar_url: null,
      created_at: new Date().toISOString(),
    };

    users.push(newUser);
    await writeJSON("users.json", users);

    // 签发 cookie
    await setAuthCookie(newUser.id);

    // 返回用户信息（不含密码哈希）
    const { password_hash: _, ...safeUser } = newUser;
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error("[register] 错误:", err);
    return NextResponse.json(
      { error: "注册失败，请稍后重试" },
      { status: 500 }
    );
  }
}
