/**
 * PointerAura —— 指针光环组件
 *
 * 在鼠标周围渲染柔光光环，颜色随时间和天气动态变化。
 * 包含极慢的呼吸脉冲动画（GSAP）。
 *
 * 设计理念：
 * - 不是光标特效，而是访客在环境中"存在感"的体现
 * - 光环飘浮于粒子之上、色彩叠加之下
 * - prefers-reduced-motion 时完全不渲染
 */

"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePointerAura } from "@/hooks/usePointerAura";
import type { AuraPosition } from "@/hooks/usePointerAura";
import type { Atmosphere, AtmosphereEffect, TimeOfDay } from "@/types/environment";

interface PointerAuraProps {
  auraPosRef: React.MutableRefObject<AuraPosition>;
  atmosphere: Atmosphere | null;
}

/* ================================================================
 * 颜色映射表
 *
 * center: 中心色标（较高透明度，肉眼可见的柔光）
 * edge:   边缘色标（极低透明度，自然过渡到透明）
 *
 * 25 项覆盖：5 时段 × 5 天气效果
 * ================================================================ */

interface AuraColor {
  center: string;
  edge: string;
}

/** rgba → 取相同 RGB 但乘上透明度系数 */
function dim(color: string, factor: number): string {
  const m = color.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  if (!m) return color;
  const [, r, g, b, a] = m;
  return `rgba(${r},${g},${b},${(parseFloat(a) * factor).toFixed(3)})`;
}

function getAuraColor(
  timeOfDay: TimeOfDay | undefined,
  weatherEffect: AtmosphereEffect | undefined
): AuraColor {
  const tod = timeOfDay ?? "day";
  const effect = weatherEffect ?? "clear";

  /* ---- 基准色（按时段） ---- */
  const BASE: Record<TimeOfDay, AuraColor> = {
    night:   { center: "rgba(60,80,180,0.14)",  edge: "rgba(60,80,180,0.04)" },
    dawn:    { center: "rgba(255,200,150,0.11)", edge: "rgba(255,200,150,0.03)" },
    day:     { center: "rgba(255,255,250,0.09)", edge: "rgba(255,255,250,0.02)" },
    dusk:    { center: "rgba(255,160,80,0.12)",  edge: "rgba(255,160,80,0.03)" },
    evening: { center: "rgba(80,60,180,0.15)",   edge: "rgba(80,60,180,0.04)" },
  };

  /* ---- 天气修饰（叠加在基准色上） ---- */
  const WEATHER: Partial<Record<AtmosphereEffect, AuraColor>> = {
    rain:         { center: "rgba(100,140,220,0.16)", edge: "rgba(100,140,220,0.04)" },
    thunderstorm: { center: "rgba(90,100,200,0.17)",  edge: "rgba(90,100,200,0.05)" },
    snow:         { center: "rgba(220,225,240,0.13)", edge: "rgba(220,225,240,0.03)" },
    fog:          { center: "rgba(180,185,200,0.12)", edge: "rgba(180,185,200,0.03)" },
  };

  // 天气修饰存在则用它覆盖基准，否则用基准
  const weatherColor = WEATHER[effect];
  if (weatherColor) return weatherColor;

  return BASE[tod];
}

/* ================================================================
 * 组件
 * ================================================================ */

export function PointerAura({ auraPosRef, atmosphere }: PointerAuraProps) {
  const prefersReduced = useReducedMotion();
  const divRef = usePointerAura(auraPosRef, !prefersReduced);
  const breathRef = useRef<gsap.core.Tween | null>(null);

  // 无障碍：减少动画偏好 → 不渲染
  if (prefersReduced) return null;

  // 计算当前颜色
  const color = getAuraColor(atmosphere?.timeOfDay, atmosphere?.weatherEffect);

  /* ---- GSAP 呼吸动画 ---- */
  useEffect(() => {
    const el = divRef.current;
    if (!el) return;

    // 随机周期 4-6 秒，不同会话感受不同
    const duration = 4 + Math.random() * 2;

    const tween = gsap.to(el, {
      scale: 1.05,
      duration,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      overwrite: "auto",
    });
    breathRef.current = tween;

    return () => {
      tween.kill();
    };
  }, [divRef]);

  return (
    <div
      ref={divRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        width: "360px",
        height: "360px",
        borderRadius: "50%",
        transform: "translate(-50%, -50%)",
        background: `radial-gradient(circle at center, ${color.center} 0%, ${color.edge} 50%, transparent 70%)`,
        filter: "blur(24px)",
        opacity: 0,
        pointerEvents: "none",
        zIndex: 6,
        willChange: "left, top, opacity, transform",
        transition: "opacity 0.3s ease",
      }}
    />
  );
}
