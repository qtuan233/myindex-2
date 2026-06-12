/**
 * SceneRenderer —— 单个场景渲染器
 *
 * 支持：
 * - 固定背景图 (imageSlot) 或随机背景图（从图片池选取）
 * - 指定浮动图 (floatingImages) + 随机浮动图 (randomFloatingCount)
 */

"use client";

import { useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import type { SceneConfig, FloatingSize, FloatingPosition } from "@/types/config";
import { IMAGES } from "@/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { GlassPanel } from "@/components/effects/GlassPanel";
import { FloatingImageCard } from "@/components/scenes/FloatingImageCard";
import { allocImage, allocImages } from "@/lib/imageAllocator";
import type { AuraPosition } from "@/hooks/usePointerAura";

interface SceneRendererProps {
  config: SceneConfig;
  onEnterArchive?: (imageSrc: string) => void;
  /** Pointer Aura 位置引用（传递给浮动卡片） */
  auraPosRef?: React.MutableRefObject<AuraPosition> | null;
}

const ALL_POSITIONS: FloatingPosition[] = [
  "top-left", "top-right", "bottom-left", "bottom-right",
];

const ALL_SIZES: FloatingSize[] = ["small", "medium"];

/* ---- 主组件 ---- */
export function SceneRenderer({ config, onEnterArchive, auraPosRef }: SceneRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const prefersReduced = useReducedMotion();

  // 点击图片进入存档
  const handleArchiveClick = useCallback(() => {
    if (bgRef.current && onEnterArchive) {
      onEnterArchive(bgRef.current);
    }
  }, [onEnterArchive]);

  // 鼠标滚轮向下 → 进入存档
  useEffect(() => {
    if (!onEnterArchive) return;
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.deltaY > 50 && bgRef.current) {
        e.preventDefault();
        onEnterArchive(bgRef.current);
      }
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [onEnterArchive]);

  // 从全局分配器取背景图（useRef 防 Strict Mode 重复调用）
  const bgRef = useRef("");
  if (!bgRef.current) {
    bgRef.current = config.imageSlot
      ? IMAGES[config.imageSlot].src
      : allocImage();
  }

  // 从全局分配器取浮动图
  const floatingRef = useRef<Array<{
    src: string; alt: string; position: FloatingPosition; size: FloatingSize;
  }> | null>(null);
  if (!floatingRef.current) {
    const count = config.randomFloatingCount ?? 0;
    floatingRef.current = count > 0
      ? allocImages(count).map((src, i) => ({
          src,
          alt: `浮动图 ${i + 1}`,
          position: ALL_POSITIONS[i % ALL_POSITIONS.length],
          size: ALL_SIZES[i % ALL_SIZES.length],
        }))
      : [];
  }

  // 合并所有浮动图（指定 + 随机）
  const allFloatingImages = [
    ...(config.floatingImages ?? []),
    ...(floatingRef.current ?? []),
  ];

  // 文字入场动画
  useEffect(() => {
    if (prefersReduced) return;
    if (!quoteRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        quoteRef.current,
        { opacity: 0, y: 20 },
        { opacity: 0.5, y: 0, duration: 1.2, delay: 0.3, ease: "power2.out" }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
    >
      {/* 全屏背景图（点击进入存档） */}
      {bgRef.current && (
        <div
          className="absolute inset-0 w-full h-full cursor-pointer group"
          onClick={handleArchiveClick}
        >
          {/* 用户上传的图片用原生 img（Next.js Image 无法优化运行时新增文件） */}
          {bgRef.current.startsWith("/uploads/") ? (
            <img
              src={bgRef.current}
              alt="场景背景"
              className="w-full h-full object-cover"
            />
          ) : (
            <Image
              src={bgRef.current}
              alt="场景背景"
              fill
              className="object-cover"
              sizes="100vw"
              quality={85}
              priority
            />
          )}
          {/* 微弱的存档提示 */}
          {onEnterArchive && (
            <div className="absolute inset-0 flex items-center justify-center
                           opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none">
              <div className="glass px-5 py-2 rounded-full"
                style={{ background: "rgba(0,0,0,0.4)" }}>
                <span className="text-[10px] font-[200] tracking-[0.2em]"
                  style={{ color: "rgba(255,255,255,0.5)" }}>
                  查看存档
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 无图片时的暗色后备 */}
      {!bgRef.current && (
        <div className="absolute inset-0 bg-black" />
      )}

      {/* 暗色渐变遮罩 */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

      {/* 浮动覆盖图（Steam 风格 3D 交互） */}
      {allFloatingImages.map((fi, i) => (
        <FloatingImageCard
          key={`${fi.src}-${i}`}
          src={fi.src}
          alt={fi.alt}
          position={fi.position}
          size={fi.size ?? "medium"}
          delay={0.2 + i * 0.12}
          auraPosRef={auraPosRef}
        />
      ))}

      {/* 引用文字 */}
      {config.quote && (
        <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none px-8">
          <p
            ref={quoteRef}
            className="text-lg sm:text-xl md:text-2xl font-[200] tracking-[0.2em] text-center"
            style={{
              color: "rgba(255,255,255,0.5)",
              opacity: prefersReduced ? 0.5 : 0,
            }}
          >
            {config.quote}
          </p>
        </div>
      )}

      {/* 玻璃面板 */}
      {config.glassPanel && (
        <GlassPanel
          text={config.glassPanel.text}
          position={config.glassPanel.position}
          isVisible={true}
        />
      )}
    </div>
  );
}
