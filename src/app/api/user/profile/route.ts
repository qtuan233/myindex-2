/**
 * /api/user/profile —— 用户画像
 *
 * GET   → 获取当前用户画像（含统计）
 * PATCH → 更新头像 URL（body: { avatar_url: string }）
 */

import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import type { UserProfile, ArchiveItem } from "@/types/config";
import type { EchoLike } from "@/types/config";

interface UserRecord {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  avatar_url: string | null;
  created_at: string;
}

interface EchoRecord {
  id: number;
  user_id: string;
}

interface FavoriteRecord {
  id: number;
  user_id: string;
}

/** 获取用户画像 + 统计 */
export async function GET() {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const [users, echoes, favorites, images] = await Promise.all([
      readJSON<UserRecord[]>("users.json"),
      readJSON<EchoRecord[]>("echoes.json"),
      readJSON<FavoriteRecord[]>("favorites.json"),
      readJSON<ArchiveItem[]>("images.json"),
    ]);

    const user = users.find((u) => u.id === auth.userId);
    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    const profile: UserProfile = {
      username: user.username,
      email: user.email,
      user_id: user.id,
      avatar_url: user.avatar_url,
      created_at: user.created_at,
      stats: {
        echoes: echoes.filter((e) => e.user_id === auth.userId).length,
        favorites: favorites.filter((f) => f.user_id === auth.userId).length,
        uploads: images.filter((img) => img.uploaded_by === auth.userId).length,
      },
    };

    return NextResponse.json(profile);
  } catch (err) {
    console.error("[user/profile GET] 错误:", err);
    return NextResponse.json({ error: "获取画像失败" }, { status: 500 });
  }
}

/** 更新头像 URL */
export async function PATCH(request: Request) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { avatar_url } = (await request.json()) as {
      avatar_url?: string;
    };
    if (!avatar_url) {
      return NextResponse.json(
        { error: "avatar_url 为必填项" },
        { status: 400 }
      );
    }

    const users = await readJSON<UserRecord[]>("users.json");
    const idx = users.findIndex((u) => u.id === auth.userId);
    if (idx === -1) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    users[idx].avatar_url = avatar_url;
    await writeJSON("users.json", users);

    return NextResponse.json({ success: true, avatar_url });
  } catch (err) {
    console.error("[user/profile PATCH] 错误:", err);
    return NextResponse.json({ error: "更新头像失败" }, { status: 500 });
  }
}
