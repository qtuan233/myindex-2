/**
 * HeroScene —— 全屏 Hero（点击式切换版本）
 *
 * 与滚动版 HeroSection 的区别：
 * - ENTER 按钮触发场景切换而非滚动
 * - 无需 Lenis 依赖
 */

"use client";

import { HeroBackground } from "./HeroBackground";
import { HeroTitle } from "./HeroTitle";
import { EnterButton } from "./EnterButton";
import { SITE_CONFIG } from "@/config";

interface HeroSceneProps {
  onEnter: () => void;
}

export function HeroScene({ onEnter }: HeroSceneProps) {
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      {/* 背景层 */}
      <HeroBackground />

      {/* 暗色渐变叠加层 */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none" />

      {/* 内容层 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        {/* 标题定位在 38% vh */}
        <div
          className="flex flex-col items-center pointer-events-auto"
          style={{ marginTop: "-5vh" }}
        >
          <HeroTitle
            title={SITE_CONFIG.title}
            subtitle={SITE_CONFIG.subtitle}
          />

          {/* ENTER 按钮 */}
          <div className="mt-16">
            <EnterButton onClick={onEnter} />
          </div>
        </div>
      </div>
    </div>
  );
}
