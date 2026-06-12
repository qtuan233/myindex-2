/**
 * id-generator.ts —— 单调递增 ID 生成器
 *
 * 从已有数组中找出最大 id，返回 max+1（最小为 1）。
 * 替代数据库自增 ID。
 */

/**
 * 返回下一个可用 ID（当前最大 ID + 1）。
 * 空数组返回 1。
 */
export function nextId<T extends { id: number }>(items: T[]): number {
  if (items.length === 0) return 1;
  const max = Math.max(...items.map((i) => i.id));
  // 防御数据损坏：如果 ID 不是有效数字，返回 1
  if (!Number.isFinite(max)) return 1;
  return max + 1;
}
