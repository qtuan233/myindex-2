/**
 * AtmosphereOverlay —— 色彩分级叠加层
 *
 * 单一全屏 <div>，使用 CSS backdrop-filter + 半透明背景色
 * 对底层所有内容施加时间/天气驱动的色彩偏移。
 *
 * 过渡由 CSS transition（3 秒缓动）处理，无 GSAP 参与。
 * z-index: 25（高于粒子/场景，低于 HUD/叠加层）。
 */

"use client";

import type { Atmosphere } from "@/types/environment";

interface AtmosphereOverlayProps {
  atmosphere: Atmosphere | null;
}

export function AtmosphereOverlay({ atmosphere }: AtmosphereOverlayProps) {
  if (!atmosphere) return null;

  // "none" 的 filter 对 backdrop-filter 无效，用空字符串
  const filter = atmosphere.cssFilter === "none" ? undefined : atmosphere.cssFilter;

  return (
    <div
      className="fixed inset-0 z-[25] pointer-events-none"
      style={{
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        background: atmosphere.overlayColor,
        transition:
          "backdrop-filter 3s ease, -webkit-backdrop-filter 3s ease, background-color 3s ease",
      }}
    />
  );
}
