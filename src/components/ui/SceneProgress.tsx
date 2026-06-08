/**
 * SceneProgress —— 顶部场景导航栏
 *
 * 固定在顶部的玻璃导航条：
 *   首 · 01 02 03 04 05 06 · 末
 * 点击可跳转任意页面（Hero → 场景 → Ending）。
 */

"use client";

import { useExperience, SCENE_HERO, SCENE_ENDING } from "@/components/experience/Experience";

interface SceneProgressProps {
  current: number;
  total: number;
  isEnding: boolean;
}

/** 导航项按钮 */
function NavItem({
  label,
  isActive,
  onClick,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="relative px-2.5 py-1 cursor-pointer select-none
                 transition-all duration-500 group"
    >
      <span
        className="text-xs font-[200] tracking-[0.15em] transition-colors duration-500"
        style={{
          color: isActive
            ? "rgba(255,255,255,0.85)"
            : "rgba(255,255,255,0.25)",
        }}
      >
        {label}
      </span>

      {/* 活跃指示线 */}
      <span
        className="absolute bottom-0 left-1/2 -translate-x-1/2 h-px
                   transition-all duration-500 rounded-full"
        style={{
          width: isActive ? "60%" : "0%",
          backgroundColor: "rgba(255,255,255,0.35)",
        }}
      />

      {/* Hover 微光 */}
      <span
        className="absolute inset-0 rounded-full transition-opacity duration-300
                   opacity-0 group-hover:opacity-100"
        style={{ background: "rgba(255,255,255,0.04)" }}
      />
    </button>
  );
}

/** 分隔点 */
function Separator() {
  return (
    <span
      className="text-xs select-none"
      style={{ color: "rgba(255,255,255,0.1)" }}
    >
      ·
    </span>
  );
}

export function SceneProgress({ current, total, isEnding: _isEnding }: SceneProgressProps) {
  const { goToScene, isTransitioning } = useExperience();

  const handleClick = (sceneNum: number) => {
    if (isTransitioning) return;
    if (sceneNum === current) return;
    goToScene(sceneNum);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div
        className="glass flex items-center gap-0.5 px-3 py-2 mt-4 rounded-full pointer-events-auto"
        style={{
          backdropFilter: "blur(16px) saturate(180%)",
          WebkitBackdropFilter: "blur(16px) saturate(180%)",
        }}
      >
        {/* 首页 — Hero */}
        <NavItem
          label="首"
          isActive={current === SCENE_HERO}
          onClick={() => handleClick(SCENE_HERO)}
        />
        <Separator />

        {/* 场景 01~06 */}
        {Array.from({ length: total }, (_, i) => {
          const sceneNum = i + 1;
          return (
            <NavItem
              key={i}
              label={String(sceneNum).padStart(2, "0")}
              isActive={sceneNum === current}
              onClick={() => handleClick(sceneNum)}
            />
          );
        })}

        <Separator />
        {/* 末页 — Ending */}
        <NavItem
          label="末"
          isActive={current === SCENE_ENDING}
          onClick={() => handleClick(SCENE_ENDING)}
        />
      </div>
    </nav>
  );
}
