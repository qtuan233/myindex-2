/**
 * storage.ts —— JSON 文件原子读写工具
 *
 * 所有数据以 JSON 数组形式存储在项目根目录 /data/ 下。
 * 使用 process.cwd() 解析路径，兼容 next dev 和 next start。
 * 写入采用 "先写临时文件再 rename" 的原子策略，防止并发写入损坏。
 */

import fs from "fs/promises";
import path from "path";

/* ---- 数据目录 ---- */

/** 项目根目录下的 data/ 文件夹（process.cwd() 在 dev/start 下都指向项目根） */
const DATA_DIR = path.join(process.cwd(), "data");

/* ---- 公共 API ---- */

/**
 * 读取 JSON 文件，反序列化为 T 类型。
 * 文件不存在时返回空数组（安全默认值）。
 */
export async function readJSON<T>(filename: string): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    const e = err as NodeJS.ErrnoException;
    if (e.code === "ENOENT") {
      // 文件不存在 → 返回空数组（大部分数据文件都是数组）
      return (Array.isArray([] as unknown as T) ? [] : {}) as unknown as T;
    }
    throw err;
  }
}

/**
 * 写入 JSON 文件（原子操作：先写 .tmp 再 rename）。
 * 确保写入过程中不会读到半截数据。
 */
export async function writeJSON<T>(filename: string, data: T): Promise<void> {
  const filePath = path.join(DATA_DIR, filename);
  const tmpPath = filePath + ".tmp";

  // 确保 data 目录存在
  await fs.mkdir(DATA_DIR, { recursive: true });

  // 先写临时文件
  const content = JSON.stringify(data, null, 2);
  await fs.writeFile(tmpPath, content, "utf-8");

  // 原子替换
  await fs.rename(tmpPath, filePath);
}
