/**
 * 图片分配器 —— 全局单例
 *
 * 确保整个浏览体验中每张图片只出现一次。
 * 首次调用时自动打乱图片池，按需分配，用尽后重新洗牌。
 */

import { IMAGE_POOL } from "@/config/image-pool";

let pool: string[] = [];
let index = 0;

function shuffle(): void {
  pool = [...IMAGE_POOL].sort(() => Math.random() - 0.5);
  index = 0;
}

/** 取一张不重复的图片，用尽自动重洗 */
export function allocImage(): string {
  if (pool.length === 0 && IMAGE_POOL.length > 0) shuffle();
  if (pool.length === 0) return "";
  if (index >= pool.length) shuffle();
  return pool[index++];
}

/** 一次取 n 张不重复的图片 */
export function allocImages(n: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < n; i++) result.push(allocImage());
  return result.filter(Boolean);
}
