/**
 * POST /api/upload —— 上传图片文件
 *
 * 接受 multipart/form-data（字段名 "file"）。
 * 文件保存到 /public/uploads/img/{timestamp}-{sanitized}.{ext}。
 *
 * 限制：JPEG/PNG/WebP/GIF/AVIF，最大 50MB。
 * 文件直接保存至本地 public/uploads/ 目录。
 */

import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { verifyAuth } from "@/lib/auth-local";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];
const MAX_SIZE = 50 * 1024 * 1024; // 50MB
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** 清理文件名（只保留字母数字下划线连字符） */
function sanitizeFileName(name: string): string {
  return name
    .replace(/\.[^.]+$/, "") // 去掉扩展名
    .replace(/[^a-zA-Z0-9_\-一-鿿]/g, "_") // 替换非法字符
    .slice(0, 80); // 限制长度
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
        { error: "图片文件不能超过 50MB" },
        { status: 400 }
      );
    }

    // 生成文件名
    const ext = EXT_MAP[file.type] || "jpg";
    const safeName = sanitizeFileName(file.name);
    const timestamp = Date.now();
    const fileName = `${timestamp}-${safeName}.${ext}`;

    // 写入文件
    const uploadDir = path.join(process.cwd(), "public", "uploads", "img");
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const storagePath = `/uploads/img/${fileName}`;
    return NextResponse.json({ storage_path: storagePath });
  } catch (err) {
    console.error("[upload] 错误:", err);
    return NextResponse.json({ error: "图片上传失败" }, { status: 500 });
  }
}
