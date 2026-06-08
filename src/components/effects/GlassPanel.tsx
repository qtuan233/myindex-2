/**
 * GlassPanel —— 浮动玻璃面板
 *
 * 可配置位置的 backdrop-blur 面板，
 * 带有入场动画。用于场景中偶尔出现。
 */

"use client";

import { useRef, useEffect } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { GlassPanelPosition } from "@/types/config";

interface GlassPanelProps {
  text: string;
  position: GlassPanelPosition;
  /** 当前场景滚动进度 */
  progress: number;
  /** 是否已进入视口 */
  isVisible: boolean;
}

/** 位置 → Tailwind 定位类 */
const positionClasses: Record<GlassPanelPosition, string> = {
  "top-left": "top-16 left-8 md:left-16",
  "top-right": "top-16 right-8 md:right-16",
  "bottom-left": "bottom-24 left-8 md:left-16",
  "bottom-right": "bottom-24 right-8 md:right-16",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

/** 位置 → 入场方向 */
const entryDirection: Record<GlassPanelPosition, { x: number; y: number }> = {
  "top-left": { x: -30, y: 0 },
  "top-right": { x: 30, y: 0 },
  "bottom-left": { x: -30, y: 0 },
  "bottom-right": { x: 30, y: 0 },
  center: { x: 0, y: 20 },
};

export function GlassPanel({
  text,
  position,
  progress: _progress,
  isVisible,
}: GlassPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);
  const prefersReduced = useReducedMotion();

  // 场景离开时重置动画标记
  useEffect(() => {
    if (!isVisible) {
      const timer = setTimeout(() => {
        hasAnimatedRef.current = false;
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  // 入场动画
  useEffect(() => {
    if (prefersReduced) {
      if (panelRef.current) {
        gsap.set(panelRef.current, { opacity: 1 });
      }
      return;
    }
    if (!isVisible) return;
    if (hasAnimatedRef.current) return;
    if (!panelRef.current) return;

    hasAnimatedRef.current = true;

    const dir = entryDirection[position];
    const ctx = gsap.context(() => {
      gsap.fromTo(
        panelRef.current,
        {
          opacity: 0,
          x: dir.x,
          y: dir.y,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 1.0,
          delay: 0.8,
          ease: "power3.out",
        }
      );
    });

    return () => ctx.revert();
  }, [isVisible, position, prefersReduced]);

  return (
    <div
      ref={panelRef}
      className={`glass absolute z-20 px-6 py-4 rounded-2xl opacity-0 ${positionClasses[position]}`}
      style={{ pointerEvents: "auto" }}
    >
      <p
        className="text-sm sm:text-base font-[200] tracking-[0.15em] whitespace-nowrap"
        style={{ color: "rgba(255,255,255,0.7)" }}
      >
        {text}
      </p>
    </div>
  );
}
