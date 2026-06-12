/**
 * POST /api/user/avatar —— 上传头像文件
 *
 * 接受 multipart/form-data（字段名 "file"）。
 * 文件保存到 /public/uploads/avatars/{userId}.{ext}。
 * 成功后自动更新 users.json 中的 avatar_url。
 *
 * 限制：JPEG/PNG/WebP/GIF/AVIF，最大 5MB。
 */

import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { readJSON, writeJSON } from "@/lib/storage";
import { verifyAuth } from "@/lib/auth-local";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

interface UserRecord {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  avatar_url: string | null;
  created_at: string;
}

export async function POST(request: Request) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    // 解析 multipart form
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "未选择文件" }, { status: 400 });
    }

    // 类型校验
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "仅支持 JPEG / PNG / WebP / GIF / AVIF 格式" },
        { status: 400 }
      );
    }

    // 大小校验
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "头像文件不能超过 5MB" },
        { status: 400 }
      );
    }

    // 写入文件
    const ext = EXT_MAP[file.type] || "jpg";
    const fileName = `${auth.userId}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    // 更新 avatar_url
    const avatarUrl = `/uploads/avatars/${fileName}`;
    const users = await readJSON<UserRecord[]>("users.json");
    const idx = users.findIndex((u) => u.id === auth.userId);
    if (idx !== -1) {
      users[idx].avatar_url = avatarUrl;
      await writeJSON("users.json", users);
    }

    return NextResponse.json({ avatar_url: avatarUrl });
  } catch (err) {
    console.error("[user/avatar] 错误:", err);
    return NextResponse.json({ error: "头像上传失败" }, { status: 500 });
  }
}
