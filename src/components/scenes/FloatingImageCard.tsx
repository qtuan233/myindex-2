/**
 * FloatingImageCard —— 浮动图片卡片（Steam 风格 3D 交互）
 *
 * 效果：
 * - 3D 倾斜：鼠标位置驱动 rotateX/Y（±8deg）
 * - 动态高光：径向渐变跟随鼠标
 * - Pointer Aura 联动：光环靠近时增强倾斜灵敏度 +10%、光晕 +20%
 * - 入场动画：opacity 0→1 + scale 0.95→1（1.2s power2.out）
 * - 离开恢复：GSAP 0.5s 平滑归位
 *
 * 性能：
 * - rAF 驱动力矩计算 + 直接 DOM 写入，零 React re-render
 * - will-change: transform 预通知合成器
 * - prefers-reduced-motion 时仅显示静态卡片
 */

"use client";

import { useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { FloatingSize, FloatingPosition } from "@/types/config";
import type { AuraPosition } from "@/hooks/usePointerAura";

/* ---- Props ---- */

interface FloatingImageCardProps {
  src: string;
  alt: string;
  position: FloatingPosition;
  size: FloatingSize;
  delay: number;
  /** Pointer Aura 位置引用（用于联动增强） */
  auraPosRef?: React.MutableRefObject<AuraPosition> | null;
}

/* ---- 尺寸 → Tailwind 类 ---- */

const sizeMap: Record<FloatingSize, string> = {
  small: "w-36 md:w-44",
  medium: "w-52 md:w-64",
  large: "w-72 md:w-96",
};

/* ---- 位置 → Tailwind 类 ---- */

const POSITION_CLASSES: Record<string, string> = {
  "top-left": "top-20 left-6 md:left-12",
  "top-right": "top-20 right-6 md:right-12",
  "bottom-left": "bottom-28 left-6 md:left-12",
  "bottom-right": "bottom-28 right-6 md:right-12",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

/* ---- 常量 ---- */

/** 视角深度 */
const PERSPECTIVE = 1000;
/** 最大旋转角度（度） */
const MAX_TILT = 8;
/** 最大缩放 */
const MAX_SCALE = 1.03;
/** 退出恢复时长（秒） */
const EXIT_DURATION = 0.5;
/** 高光跟随的额外偏移系数（视差：120%） */
const HIGHLIGHT_PARALLAX = 1.2;
/** Aura 影响半径（px） */
const AURA_RADIUS = 200;
/** Aura 灵敏度增益 */
const AURA_SENSITIVITY_BOOST = 1.10;
/** Aura 光晕增益 */
const AURA_GLOW_BOOST = 1.20;

/* ================================================================
 * 组件
 * ================================================================ */

export function FloatingImageCard({
  src,
  alt,
  position,
  size,
  delay,
  auraPosRef,
}: FloatingImageCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const isHovering = useRef(false);
  const prefersReduced = useReducedMotion();

  /* ---- 入场动画（GSAP） ---- */

  useEffect(() => {
    if (!cardRef.current) return;
    if (prefersReduced) {
      cardRef.current.style.opacity = "1";
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.95 },
        {
          opacity: 1,
          scale: 1,
          duration: 1.2,
          delay,
          ease: "power2.out",
        }
      );
    });

    return () => ctx.revert();
  }, [delay, prefersReduced]);

  /* ---- 3D 倾斜交互（rAF + 直接 DOM） ---- */

  useEffect(() => {
    if (prefersReduced) return;

    const card = cardRef.current;
    const highlight = highlightRef.current;
    if (!card) return;

    /** 当前缓动值（lerp 用） */
    let currentRX = 0;
    let currentRY = 0;
    let currentScale = 1;
    let currentHX = 50; // 高光 X（百分比）
    let currentHY = 50; // 高光 Y（百分比）
    let currentGlow = 0; // 额外光晕透明度

    /** 目标值 */
    let targetRX = 0;
    let targetRY = 0;
    let targetScale = 1;
    let targetHX = 50;
    let targetHY = 50;
    let targetGlow = 0;

    /** Lerp 系数 */
    const LERP = 0.12;

    /* ---- 鼠标相对卡片位置（-0.5 ~ 0.5） ---- */
    const getMouseRatio = (e: MouseEvent): { rx: number; ry: number } => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;   // -0.5 ~ 0.5
      const y = (e.clientY - rect.top) / rect.height - 0.5;   // -0.5 ~ 0.5
      return { rx: x, ry: y };
    };

    /* ---- 鼠标进入 ---- */
    const handleEnter = () => {
      isHovering.current = true;
    };

    /* ---- 鼠标移动 ---- */
    const handleMove = (e: MouseEvent) => {
      if (!isHovering.current) return;
      const { rx, ry } = getMouseRatio(e);

      // Aura 灵敏度增益
      let sensitivity = 1;
      let glowBoost = 0;
      if (auraPosRef?.current?.visible) {
        const rect = card.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = auraPosRef.current.x - cx;
        const dy = auraPosRef.current.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < AURA_RADIUS) {
          const factor = 1 - dist / AURA_RADIUS;
          sensitivity += factor * (AURA_SENSITIVITY_BOOST - 1);
          glowBoost = factor * AURA_GLOW_BOOST;
        }
      }

      // 旋转：鼠标靠近哪个角，哪个角下沉
      targetRX = -ry * MAX_TILT * 2 * sensitivity;
      targetRY = rx * MAX_TILT * 2 * sensitivity;
      // 限制最大角度
      targetRX = Math.max(-MAX_TILT, Math.min(MAX_TILT, targetRX));
      targetRY = Math.max(-MAX_TILT, Math.min(MAX_TILT, targetRY));

      targetScale = MAX_SCALE;
      targetHX = 50 + rx * 100 * HIGHLIGHT_PARALLAX;
      targetHY = 50 + ry * 100 * HIGHLIGHT_PARALLAX;
      targetGlow = glowBoost;
    };

    /* ---- 鼠标离开 ---- */
    const handleLeave = () => {
      isHovering.current = false;
      targetRX = 0;
      targetRY = 0;
      targetScale = 1;
      targetHX = 50;
      targetHY = 50;
      targetGlow = 0;

      // GSAP 平滑归位
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        scale: 1,
        duration: EXIT_DURATION,
        ease: "power3.out",
        overwrite: "auto",
      });
      if (highlight) {
        gsap.to(highlight, {
          opacity: 0.02,
          duration: EXIT_DURATION,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    };

    /* ---- rAF 渲染循环 ---- */
    const tick = () => {
      // Lerp 平滑
      currentRX += (targetRX - currentRX) * LERP;
      currentRY += (targetRY - currentRY) * LERP;
      currentScale += (targetScale - currentScale) * LERP;
      currentHX += (targetHX - currentHX) * LERP;
      currentHY += (targetHY - currentHY) * LERP;
      currentGlow += (targetGlow - currentGlow) * LERP;

      // 应用变换（仅在 hover 期间覆盖 GSAP 的归位动画）
      if (isHovering.current) {
        card.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg) scale(${currentScale.toFixed(3)})`;
      }

      // 更新高光
      if (highlight) {
        const glowBase = 0.02 + currentGlow * 0.08;
        highlight.style.background =
          `radial-gradient(circle at ${currentHX.toFixed(1)}% ${currentHY.toFixed(1)}%, rgba(255,255,255,${glowBase.toFixed(3)}) 0%, transparent 60%)`;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    // 启动 rAF
    card.addEventListener("mouseenter", handleEnter);
    card.addEventListener("mousemove", handleMove);
    card.addEventListener("mouseleave", handleLeave);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      card.removeEventListener("mouseenter", handleEnter);
      card.removeEventListener("mousemove", handleMove);
      card.removeEventListener("mouseleave", handleLeave);
      // 复位
      card.style.transform = "";
      if (highlight) {
        highlight.style.background = "";
      }
    };
  }, [prefersReduced, auraPosRef]);

  /* ---- 渲染 ---- */

  return (
    <div
      ref={cardRef}
      className={`absolute z-10 ${POSITION_CLASSES[position] ?? "bottom-right"}`}
      style={{
        opacity: 0,
        willChange: "transform",
        transformOrigin: "center center",
      }}
    >
      {/* 图片容器 */}
      <div
        className={`${sizeMap[size]} aspect-[4/3] relative rounded-xl overflow-hidden`}
        style={{
          boxShadow:
            "0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08), inset 0 0 0 1px rgba(255,255,255,0.06)",
          pointerEvents: "auto",
        }}
      >
        {/* 图片 */}
        {src.startsWith("/uploads/") ? (
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            fill
            className="object-cover"
            sizes={
              size === "small" ? "180px" : size === "medium" ? "280px" : "380px"
            }
            quality={80}
            draggable={false}
          />
        )}

        {/* 动态高光层（视差偏移） */}
        <div
          ref={highlightRef}
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.02) 0%, transparent 60%)",
          }}
        />

        {/* 静态玻璃反光（始终存在） */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 50%, rgba(0,0,0,0.1) 100%)",
          }}
        />
      </div>
    </div>
  );
}
