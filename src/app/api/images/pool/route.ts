/**
 * GET /api/images/pool —— 获取图片池（仅路径数组）
 *
 * 从 images.json 读取所有存储路径。
 * 供 Experience.tsx 启动时加载所有用户上传图到场景轮播池。
 */

import { NextResponse } from "next/server";
import { readJSON } from "@/lib/storage";
import type { ArchiveItem } from "@/types/config";

export async function GET() {
  try {
    const images = await readJSON<ArchiveItem[]>("images.json");
    const paths = images.map((img) => img.storage_path);
    return NextResponse.json(paths);
  } catch (err) {
    console.error("[images/pool] 错误:", err);
    return NextResponse.json([]);
  }
}
