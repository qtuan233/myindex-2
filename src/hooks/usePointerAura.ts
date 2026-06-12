/**
 * usePointerAura —— 指针追踪 Hook
 *
 * 追踪鼠标位置、应用惯性平滑、将结果写入共享 ref。
 * PointerAura 组件通过返回的 divRef 直接操作 DOM 定位。
 * WeatherCanvas 通过 auraPosRef 读取光环位置实现粒子响应。
 */

"use client";

import { useRef, useEffect } from "react";

/* ---- 共享位置类型 ---- */
export interface AuraPosition {
  x: number;       // 当前平滑后的 X 坐标（CSS 像素）
  y: number;       // 当前平滑后的 Y 坐标
  visible: boolean; // 鼠标是否在窗口内
}

/** 惯性系数：越小延迟越明显，0.08 产生自然漂浮感 */
const LERP = 0.08;

/**
 * @param auraPosRef  共享位置 ref（Experience 持有，PointerAura 写入，WeatherCanvas 读取）
 * @param enabled     是否启用追踪（prefers-reduced-motion 时传入 false）
 * @returns           光环 div 的 ref（PointerAura 组件直接操作其 DOM）
 */
export function usePointerAura(
  auraPosRef: React.MutableRefObject<AuraPosition>,
  enabled: boolean
) {
  const divRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef(0);
  const targetRef = useRef({ x: 0, y: 0 });
  const smoothRef = useRef({ x: 0, y: 0, visible: false });
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    // 首次初始化：平滑坐标设为视口中心（避免从 (0,0) 跳变）
    if (!initializedRef.current) {
      smoothRef.current = {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        visible: false,
      };
      targetRef.current = { ...smoothRef.current };
      initializedRef.current = true;
    }

    /* ---- 事件处理 ---- */
    const handleMove = (e: MouseEvent) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      auraPosRef.current.visible = true;
    };

    const handleLeave = () => {
      auraPosRef.current.visible = false;
      smoothRef.current.visible = false;
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    /* ---- rAF 惯性平滑循环 ---- */
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);

      const target = targetRef.current;
      const smooth = smoothRef.current;

      // Lerp 平滑
      smooth.x += (target.x - smooth.x) * LERP;
      smooth.y += (target.y - smooth.y) * LERP;
      smooth.visible = auraPosRef.current.visible;

      // 写入共享 ref（WeatherCanvas 读取）
      auraPosRef.current.x = smooth.x;
      auraPosRef.current.y = smooth.y;

      // 直接操作 DOM（PointerAura div 定位）
      const el = divRef.current;
      if (el) {
        el.style.left = `${smooth.x}px`;
        el.style.top = `${smooth.y}px`;
        el.style.opacity = smooth.visible ? "1" : "0";
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    /* ---- Cleanup ---- */
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
      auraPosRef.current.visible = false;

      // 淡出光环 DOM
      const el = divRef.current;
      if (el) el.style.opacity = "0";
    };
  }, [enabled, auraPosRef]);

  return divRef;
}
