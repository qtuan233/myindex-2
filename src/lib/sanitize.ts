/**
 * 共享工具函数
 *
 * 集中管理跨组件使用的纯工具函数，避免重复定义。
 * - sanitize: 输入清洗
 * - avatarColor: 用户名 → 头像背景色
 */

/** 清理输入：去除首尾空白、过滤控制字符、限制长度 */
export function sanitize(input: string, maxLen: number): string {
  let s = input.trim();
  s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  if (s.length > maxLen) s = s.slice(0, maxLen);
  return s;
}

/** 根据用户名生成头像背景色（HSL） */
export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 20%, 35%)`;
}
