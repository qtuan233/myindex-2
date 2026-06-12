/**
 * 图片分配器 —— 全局单例
 *
 * 确保整个浏览体验中每张图片只出现一次。
 * 首次调用时自动打乱图片池，按需分配，用尽后重新洗牌。
 *
 * extendPool() 可将外部 URL（用户上传图）加入池中。
 */

import { IMAGE_POOL } from "@/config/image-pool";

let pool: string[] = [];
let index = 0;
let externalUrls: string[] = [];

function shuffle(): void {
  pool = [...IMAGE_POOL, ...externalUrls].sort(() => Math.random() - 0.5);
  index = 0;
}

/** 将外部 URL 加入图片池（去重），已初始化的池会立即重新洗牌 */
export function extendPool(urls: string[]): void {
  const existing = new Set([...IMAGE_POOL, ...externalUrls]);
  const added: string[] = [];
  for (const u of urls) {
    if (!existing.has(u)) {
      existing.add(u);
      added.push(u);
    }
  }
  if (added.length === 0) return;
  externalUrls.push(...added);
  // 如果池已在使用中，重新洗牌让新图进入轮播
  if (pool.length > 0) shuffle();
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
