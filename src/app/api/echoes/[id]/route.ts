/**
 * DELETE /api/echoes/[id] —— 删除回声
 *
 * 权限：回声作者 或 图片上传者 可删除。
 * 同时删除所有子回复和相关点赞。
 */

import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import type { EchoLike, ArchiveItem } from "@/types/config";

interface EchoRecord {
  id: number;
  image_id: number | null;
  storage_path: string | null;
  visitor_name: string;
  content: string;
  user_id: string;
  parent_id: number | null;
  created_at: string;
}

export async function DELETE(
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

    const [echoes, likes, images] = await Promise.all([
      readJSON<EchoRecord[]>("echoes.json"),
      readJSON<EchoLike[]>("echo_likes.json"),
      readJSON<ArchiveItem[]>("images.json"),
    ]);

    // 查找目标回声
    const target = echoes.find((e) => e.id === echoId);
    if (!target) {
      return NextResponse.json({ error: "回声不存在" }, { status: 404 });
    }

    // 权限检查：作者 或 图片上传者
    const isAuthor = target.user_id === auth.userId;
    const isUploader =
      target.storage_path != null
        ? images.some(
            (img) =>
              img.storage_path === target.storage_path &&
              img.uploaded_by === auth.userId
          )
        : false;

    if (!isAuthor && !isUploader) {
      return NextResponse.json({ error: "无权删除此回声" }, { status: 403 });
    }

    // 收集要删除的回声 ID（含所有子回复）
    const idsToDelete = new Set<number>();
    idsToDelete.add(echoId);

    // 递归收集子回复
    function collectChildren(parentId: number) {
      echoes.forEach((e) => {
        if (e.parent_id === parentId) {
          idsToDelete.add(e.id);
          collectChildren(e.id);
        }
      });
    }
    collectChildren(echoId);

    // 删除回声和子回复
    const newEchoes = echoes.filter((e) => !idsToDelete.has(e.id));
    // 删除相关点赞
    const newLikes = likes.filter((l) => !idsToDelete.has(l.echo_id));

    await Promise.all([
      writeJSON("echoes.json", newEchoes),
      writeJSON("echo_likes.json", newLikes),
    ]);

    return NextResponse.json({ success: true, deletedCount: idsToDelete.size });
  } catch (err) {
    console.error("[echoes DELETE] 错误:", err);
    return NextResponse.json({ error: "删除回声失败" }, { status: 500 });
  }
}
