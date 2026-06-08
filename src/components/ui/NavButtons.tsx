/**
 * NavButtons —— 实体玻璃导航按钮
 *
 * 固定在屏幕左右两侧的箭头按钮。
 * 左侧：后退 ←
 * 右侧：前进 →
 *
 * 状态：
 * - Hero（scene=0）：无后退按钮，仅有前进按钮
 * - Scene 1~6：两个按钮都显示
 * - Ending（scene=7）：仅有后退按钮，无前进按钮
 */

"use client";

import { useRef, useEffect } from "react";
import { gsap } from "@/lib/gsap";
import {
  useExperience,
  SCENE_HERO,
  SCENE_ENDING,
} from "@/components/experience/Experience";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function NavButtons() {
  const { currentScene, isTransitioning, goToNextScene, goToPrevScene } =
    useExperience();
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  const isHero = currentScene === SCENE_HERO;
  const isEnding = currentScene === SCENE_ENDING;
  const showPrev = !isHero;
  const showNext = !isEnding;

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

  // Hover 音效（视觉反馈）
  const handleMouseEnter = (btn: HTMLButtonElement | null) => {
    if (!btn) return;
    gsap.to(btn, {
      scale: 1.15,
      backgroundColor: "rgba(255,255,255,0.12)",
      boxShadow: "0 0 20px rgba(255,255,255,0.15)",
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = (btn: HTMLButtonElement | null) => {
    if (!btn) return;
    gsap.to(btn, {
      scale: 1,
      backgroundColor: "rgba(255,255,255,0.04)",
      boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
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
          className="glass fixed left-4 md:left-8 top-1/2 -translate-y-1/2
                     w-10 h-10 md:w-12 md:h-12 rounded-full
                     flex items-center justify-center cursor-pointer
                     transition-colors duration-300 select-none"
          style={{ zIndex: 80 }}
          aria-label="上一个场景"
        >
          <ChevronLeft
            size={20}
            className="opacity-60"
            strokeWidth={1.5}
          />
        </button>
      )}

      {/* 前进按钮（右侧） */}
      {showNext && (
        <button
          ref={nextRef}
          onClick={() => handleClick("next")}
          onMouseEnter={() => handleMouseEnter(nextRef.current)}
          onMouseLeave={() => handleMouseLeave(nextRef.current)}
          className="glass fixed right-4 md:right-8 top-1/2 -translate-y-1/2
                     w-10 h-10 md:w-12 md:h-12 rounded-full
                     flex items-center justify-center cursor-pointer
                     transition-colors duration-300 select-none"
          style={{ zIndex: 80 }}
          aria-label="下一个场景"
        >
          <ChevronRight
            size={20}
            className="opacity-60"
            strokeWidth={1.5}
          />
        </button>
      )}
    </>
  );
}
