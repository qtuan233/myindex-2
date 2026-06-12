/**
 * /api/images —— 图片元数据 CRUD
 *
 * GET    ?storage_path= → 查询单条或多条
 * POST   → 创建新图片记录（需登录）
 * DELETE ?storage_path= → 删除图片及所有关联数据（需上传者或管理员）
 */

import { NextRequest, NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";
import { nextId } from "@/lib/id-generator";
import { unlink } from "fs/promises";
import path from "path";
import type { ArchiveItem, EchoLike, Favorite } from "@/types/config";

/** 获取图片列表 / 单条查询 */
export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams.get("storage_path");
    const images = await readJSON<ArchiveItem[]>("images.json");

    if (sp) {
      const found = images.find((img) => img.storage_path === sp);
      return NextResponse.json(found ? [found] : []);
    }

    // 默认按创建时间倒序
    const sorted = [...images].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return NextResponse.json(sorted);
  } catch (err) {
    console.error("[images GET] 错误:", err);
    return NextResponse.json({ error: "获取图片失败" }, { status: 500 });
  }
}

/** 创建图片元数据 */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = (await request.json()) as Partial<ArchiveItem>;
    if (!body.storage_path || !body.title) {
      return NextResponse.json(
        { error: "storage_path 和 title 为必填项" },
        { status: 400 }
      );
    }

    const images = await readJSON<ArchiveItem[]>("images.json");

    const newImage: ArchiveItem = {
      id: nextId(images),
      storage_path: body.storage_path,
      title: body.title,
      author: body.author || "QTTQ",
      date: body.date || "",
      source: body.source || "",
      description: body.description || "",
      location: body.location || "",
      mood: body.mood || "",
      quote: body.quote || "",
      uploaded_by: auth.userId,
      created_at: new Date().toISOString(),
    };

    images.push(newImage);
    await writeJSON("images.json", images);

    return NextResponse.json(newImage, { status: 201 });
  } catch (err) {
    console.error("[images POST] 错误:", err);
    return NextResponse.json({ error: "创建图片记录失败" }, { status: 500 });
  }
}

/** 管理员用户 ID（站点所有者） */
const ADMIN_USER_ID = "local-admin-001";

/** EchoRecord 内部类型 */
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

/** 删除图片及所有关联数据 */
export async function DELETE(request: NextRequest) {
  try {
    // 验证登录
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const sp = request.nextUrl.searchParams.get("storage_path");
    if (!sp) {
      return NextResponse.json({ error: "缺少 storage_path 参数" }, { status: 400 });
    }

    // 仅允许删除用户上传的图片（/uploads/ 开头）
    if (!sp.startsWith("/uploads/")) {
      return NextResponse.json({ error: "仅支持删除用户上传的图片" }, { status: 400 });
    }

    // 读取图片元数据
    const images = await readJSON<ArchiveItem[]>("images.json");
    const target = images.find((img) => img.storage_path === sp);
    if (!target) {
      return NextResponse.json({ error: "图片不存在" }, { status: 404 });
    }

    // 权限检查：上传者 或 管理员
    const isUploader = target.uploaded_by === auth.userId;
    const isAdmin = auth.userId === ADMIN_USER_ID;
    if (!isUploader && !isAdmin) {
      return NextResponse.json({ error: "无权删除此图片" }, { status: 403 });
    }

    // 1. 删除文件
    try {
      const filePath = path.join(process.cwd(), "public", sp);
      await unlink(filePath);
    } catch (err) {
      console.warn("[images DELETE] 文件删除失败（可能已不存在）:", err);
    }

    // 2. 从 images.json 移除
    const newImages = images.filter((img) => img.storage_path !== sp);
    await writeJSON("images.json", newImages);

    // 3. 删除关联回声 + 点赞
    const echoes = await readJSON<EchoRecord[]>("echoes.json");
    const echoIds = new Set(
      echoes.filter((e) => e.storage_path === sp).map((e) => e.id)
    );
    const newEchoes = echoes.filter((e) => !echoIds.has(e.id));

    const likes = await readJSON<EchoLike[]>("echo_likes.json");
    const newLikes = likes.filter((l) => !echoIds.has(l.echo_id));

    await Promise.all([
      writeJSON("echoes.json", newEchoes),
      writeJSON("echo_likes.json", newLikes),
    ]);

    // 4. 删除关联收藏
    const favs = await readJSON<Favorite[]>("favorites.json");
    const newFavs = favs.filter((f) => f.storage_path !== sp);
    await writeJSON("favorites.json", newFavs);

    return NextResponse.json({
      success: true,
      deletedEchoCount: echoIds.size,
    });
  } catch (err) {
    console.error("[images DELETE] 错误:", err);
    return NextResponse.json({ error: "删除图片失败" }, { status: 500 });
  }
}
