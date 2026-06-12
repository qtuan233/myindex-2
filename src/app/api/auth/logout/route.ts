/**
 * POST /api/auth/logout —— 退出登录
 *
 * 清除 JWT cookie。
 */

import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth-local";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[logout] 错误:", err);
    return NextResponse.json(
      { error: "退出失败，请稍后重试" },
      { status: 500 }
    );
  }
}
