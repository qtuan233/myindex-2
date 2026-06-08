/**
 * HeroSection —— 全屏 Hero 区域
 *
 * 标题位于视口 38% 高度处，
 * ENTER 按钮位于标题下方。
 */

"use client";

import { HeroBackground } from "./HeroBackground";
import { HeroTitle } from "./HeroTitle";
import { EnterButton } from "./EnterButton";
import { SITE_CONFIG } from "@/config";

interface HeroSectionProps {
  onEnter: () => void;
}

export function HeroSection({ onEnter }: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="relative h-screen w-full overflow-hidden"
    >
      {/* 背景层 (z-0) */}
      <HeroBackground />

      {/* 暗色渐变叠加层 —— 增强文字可读性 */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none" />

      {/* 内容层 (z-10) */}
      <div className="absolute inset-0 flex flex-col items-center pointer-events-none">
        {/* 标题定位在 38% vh */}
        <div
          className="flex flex-col items-center pointer-events-auto"
          style={{ marginTop: "38vh" }}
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
    </section>
  );
}
