/**
 * SceneProgress —— iOS 风格顶部导航条
 *
 * 纯视觉圆点指示器，无文字标签。
 * 长条玻璃胶囊，强模糊 + 内发光。
 */

"use client";

import { useExperience, SCENE_HERO } from "@/components/experience/Experience";

interface SceneProgressProps {
  current: number;
}

/** 总共 7 个点位：首 · · · · · · */
const TOTAL_DOTS = 7; // hero + 6 scenes

export function SceneProgress({ current }: SceneProgressProps) {
  const { goToScene, isTransitioning } = useExperience();

  // current → dot index (0=hero, 1~6=scene, 7=ending)
  const activeDot = current;

  const handleClick = (dotIndex: number) => {
    if (isTransitioning) return;
    if (dotIndex === activeDot) return;
    goToScene(dotIndex);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div
        className="flex items-center gap-2.5 px-7 py-3 mt-5 rounded-full pointer-events-auto select-none"
        style={{
          // iOS 风格多层玻璃
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)",
          backdropFilter: "blur(24px) saturate(200%)",
          WebkitBackdropFilter: "blur(24px) saturate(200%)",
          // 边框：外层微弱光晕 + 内层细线
          boxShadow:
            "0 2px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.1)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {Array.from({ length: TOTAL_DOTS }, (_, i) => {
          const isActive = i === activeDot;
          const isPassed = i < activeDot;

          return (
            <button
              key={i}
              onClick={() => handleClick(i)}
              className="relative flex items-center justify-center cursor-pointer
                         transition-all duration-500 ease-out"
              style={{
                width: 24,
                height: 24,
              }}
              aria-label={`跳转到第 ${i} 页`}
            >
              {/* 圆点 */}
              <span
                className="block rounded-full transition-all duration-500 ease-out"
                style={{
                  width: isActive ? 8 : 4,
                  height: isActive ? 8 : 4,
                  backgroundColor: isActive
                    ? "rgba(255,255,255,0.9)"
                    : isPassed
                      ? "rgba(255,255,255,0.3)"
                      : "rgba(255,255,255,0.12)",
                  boxShadow: isActive
                    ? "0 0 10px rgba(255,255,255,0.4), 0 0 20px rgba(255,255,255,0.15)"
                    : "none",
                }}
              />

              {/* 活跃光环 */}
              {isActive && (
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
