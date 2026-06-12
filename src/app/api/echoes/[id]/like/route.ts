/**
 * POST /api/echoes/[id]/like —— 点赞切换
 *
 * 已赞则取消，未赞则点赞。
 * 返回 { liked: boolean, like_count: number }
 */

import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import { nextId } from "@/lib/id-generator";
import type { EchoLike } from "@/types/config";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { id } = await params;
    const echoId = parseInt(id, 10);

    const likes = await readJSON<EchoLike[]>("echo_likes.json");

    // 查找是否已点赞
    const existing = likes.find(
      (l) => l.echo_id === echoId && l.user_id === auth.userId
    );

    if (existing) {
      // 取消点赞
      const newLikes = likes.filter((l) => l.id !== existing.id);
      await writeJSON("echo_likes.json", newLikes);
      const count = newLikes.filter((l) => l.echo_id === echoId).length;
      return NextResponse.json({ liked: false, like_count: count });
    } else {
      // 点赞
      const newLike: EchoLike = {
        id: nextId(likes),
        echo_id: echoId,
        user_id: auth.userId,
        created_at: new Date().toISOString(),
      };
      likes.push(newLike);
      await writeJSON("echo_likes.json", likes);
      const count = likes.filter((l) => l.echo_id === echoId).length;
      return NextResponse.json({ liked: true, like_count: count });
    }
  } catch (err) {
    console.error("[echoes/like] 错误:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
