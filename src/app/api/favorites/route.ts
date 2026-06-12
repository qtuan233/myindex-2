/**
 * /api/favorites —— 收藏管理
 *
 * GET    → 获取当前用户的收藏列表
 * POST   → 收藏切换（body: { storage_path }）
 * DELETE → 取消收藏（body: { storage_path } 或 ?storage_path=）
 */

import { NextRequest, NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import { nextId } from "@/lib/id-generator";
import type { Favorite } from "@/types/config";

/** 获取当前用户的所有收藏 */
export async function GET() {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const favorites = await readJSON<Favorite[]>("favorites.json");
    const mine = favorites.filter((f) => f.user_id === auth.userId);
    return NextResponse.json(mine);
  } catch (err) {
    console.error("[favorites GET] 错误:", err);
    return NextResponse.json({ error: "获取收藏失败" }, { status: 500 });
  }
}

/** 收藏切换（toggle） */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { storage_path } = (await request.json()) as {
      storage_path?: string;
    };
    if (!storage_path) {
      return NextResponse.json(
        { error: "storage_path 为必填项" },
        { status: 400 }
      );
    }

    const favorites = await readJSON<Favorite[]>("favorites.json");
    const existing = favorites.find(
      (f) => f.user_id === auth.userId && f.storage_path === storage_path
    );

    if (existing) {
      // 取消收藏
      const newFavorites = favorites.filter((f) => f.id !== existing.id);
      await writeJSON("favorites.json", newFavorites);
      return NextResponse.json({ favorited: false });
    } else {
      // 添加收藏
      const newFav: Favorite = {
        id: nextId(favorites),
        user_id: auth.userId,
        storage_path,
        created_at: new Date().toISOString(),
      };
      favorites.push(newFav);
      await writeJSON("favorites.json", favorites);
      return NextResponse.json({ favorited: true });
    }
  } catch (err) {
    console.error("[favorites POST] 错误:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}

/** 取消收藏（按 storage_path） */
export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const sp = request.nextUrl.searchParams.get("storage_path");
    const body =
      sp === null
        ? ((await request.json().catch(() => ({}))) as {
            storage_path?: string;
          })
        : null;

    const storagePath = sp ?? body?.storage_path;
    if (!storagePath) {
      return NextResponse.json(
        { error: "storage_path 为必填项" },
        { status: 400 }
      );
    }

    const favorites = await readJSON<Favorite[]>("favorites.json");
    const newFavorites = favorites.filter(
      (f) => !(f.user_id === auth.userId && f.storage_path === storagePath)
    );
    await writeJSON("favorites.json", newFavorites);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[favorites DELETE] 错误:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
