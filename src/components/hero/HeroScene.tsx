/**
 * HeroScene —— 全屏 Hero
 *
 * - 点击 ENTER 或按 Enter 键 → 进入场景浏览
 * - 已登录用户上滑滚轮 → 打开用户画像
 */

"use client";

import { useEffect, useRef } from "react";
import { HeroBackground } from "./HeroBackground";
import { HeroTitle } from "./HeroTitle";
import { Clock } from "./Clock";
import { EnterButton } from "./EnterButton";
import { SITE_CONFIG } from "@/config";
import { useAuth } from "@/components/auth/AuthProvider";

interface HeroSceneProps {
  onEnter: () => void;
  onSwipeUp?: () => void;
}

export function HeroScene({ onEnter, onSwipeUp }: HeroSceneProps) {
  const { isLoggedIn } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);

  // 上滑手势 → 用户画像（仅已登录）
  useEffect(() => {
    if (!onSwipeUp || !isLoggedIn) return;
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.deltaY < -50) {
        e.preventDefault();
        onSwipeUp();
      }
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [onSwipeUp, isLoggedIn]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
    >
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
          {/* 实时时钟（仅登录后可见，置顶） */}
          <Clock />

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
