/**
 * SceneTransition —— 场景间过渡辅助
 *
 * 在点击式切换模式下，过渡由 Experience.tsx 中的覆盖层处理。
 * 此组件保留用于未来可能的滚动模式。
 */

"use client";

export function SceneTransition() {
  // 点击式切换不依赖此组件
  return null;
}
