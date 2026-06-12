/**
 * NavButtons —— 实体玻璃导航按钮
 *
 * 固定在屏幕左右两侧的箭头按钮。
 * 左侧：后退 ←
 * 右侧：前进 →
 *
 * 状态：
 * - Hero（scene=0）：无后退按钮，仅有前进按钮
 * - Scene 1~6：两个按钮都显示（无限循环）
 */

"use client";

import { useRef, useEffect } from "react";
import { gsap } from "@/lib/gsap";
import {
  useExperience,
  SCENE_HERO,
} from "@/components/experience/Experience";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";

export function NavButtons() {
  const { currentScene, isTransitioning, goToNextScene, goToPrevScene } =
    useExperience();
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  const isHero = currentScene === SCENE_HERO;
  const showPrev = !isHero;
  const showNext = !isHero; // 英雄页不显示前进（用 ENTER 按钮），其他场景始终显示

  // 按钮入场动画
  useEffect(() => {
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // 每次场景切换后微小的呼吸效果
      if (prevRef.current && showPrev) {
        gsap.fromTo(
          prevRef.current,
          { x: -10, opacity: 0.3 },
          { x: 0, opacity: 1, duration: 0.6, ease: "power2.out" }
        );
      }
      if (nextRef.current && showNext) {
        gsap.fromTo(
          nextRef.current,
          { x: 10, opacity: 0.3 },
          { x: 0, opacity: 1, duration: 0.6, ease: "power2.out" }
        );
      }
    });

    return () => ctx.revert();
  }, [currentScene, showPrev, showNext, prefersReduced]);

  // Hover 效果
  const handleMouseEnter = (btn: HTMLButtonElement | null) => {
    if (!btn) return;
    gsap.to(btn, {
      scale: 1.15,
      opacity: 0.7,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = (btn: HTMLButtonElement | null) => {
    if (!btn) return;
    gsap.to(btn, {
      scale: 1,
      opacity: 0.35,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleClick = (direction: "prev" | "next") => {
    if (isTransitioning) return;
    if (direction === "prev") goToPrevScene();
    else goToNextScene();
  };

  return (
    <>
      {/* 后退按钮（左侧） */}
      {showPrev && (
        <button
          ref={prevRef}
          onClick={() => handleClick("prev")}
          onMouseEnter={() => handleMouseEnter(prevRef.current)}
          onMouseLeave={() => handleMouseLeave(prevRef.current)}
          className="fixed left-4 md:left-8 top-1/2 -translate-y-1/2
                     w-10 h-10 md:w-12 md:h-12 rounded-full
                     flex items-center justify-center cursor-pointer select-none"
          style={{
            ...btnBaseStyle,
            zIndex: 80,
            opacity: 0.35,
            color: "rgba(255,255,255,0.55)",
          }}
          aria-label="上一个场景"
        >
          <ChevronLeft size={20} strokeWidth={1.5} className="opacity-60" />
        </button>
      )}

      {/* 前进按钮（右侧） */}
      {showNext && (
        <button
          ref={nextRef}
          onClick={() => handleClick("next")}
          onMouseEnter={() => handleMouseEnter(nextRef.current)}
          onMouseLeave={() => handleMouseLeave(nextRef.current)}
          className="fixed right-4 md:right-8 top-1/2 -translate-y-1/2
                     w-10 h-10 md:w-12 md:h-12 rounded-full
                     flex items-center justify-center cursor-pointer select-none"
          style={{
            ...btnBaseStyle,
            zIndex: 80,
            opacity: 0.35,
            color: "rgba(255,255,255,0.55)",
          }}
          aria-label="下一个场景"
        >
          <ChevronRight size={20} strokeWidth={1.5} className="opacity-60" />
        </button>
      )}
    </>
  );
}
