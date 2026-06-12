/**
 * auth-local.ts —— 本地认证工具（JWT + bcrypt）
 *
 * 认证方法映射：
 * - getSession()  → verifyAuth()
 * - signInWithPassword() → POST /api/auth/login
 * - signUp() → POST /api/auth/register
 * - signOut() → clearAuthCookie()
 * - onAuthStateChange → 无需（单用户、单标签页场景）
 *
 * 所有函数仅用于服务端（API Route / Server Component）。
 */

import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import * as jose from "jose";

/* ---- 常量 ---- */

/** JWT 密钥（生产环境通过 .env.local 的 JWT_SECRET 配置） */
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "qttq-local-dev-secret-change-me"
);

/** Cookie 名称 */
const COOKIE_NAME = "qttq_token";

/** Token 有效期（30 天） */
const TOKEN_MAX_AGE = 60 * 60 * 24 * 30;

/* ---- Cookie 操作 ---- */

/**
 * 验证当前请求的 JWT cookie，返回 userId。
 * 无效/过期/不存在 → 返回 null。
 */
export async function verifyAuth(): Promise<{ userId: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return { userId: payload.sub as string };
  } catch {
    return null;
  }
}

/**
 * 签发 JWT 并写入 httpOnly cookie。
 */
export async function setAuthCookie(userId: string): Promise<void> {
  const token = await new jose.SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: false, // 局域网无 HTTPS
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_MAX_AGE,
  });
}

/**
 * 删除认证 cookie（登出）。
 */
export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/* ---- 密码工具 ---- */

/**
 * 比对明文密码与 bcrypt 哈希。
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * 对明文密码做 bcrypt 哈希（注册时使用）。
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}
