/**
 * SceneRenderer —— 单个场景渲染器
 *
 * 支持：
 * - 固定背景图 (imageSlot) 或随机背景图（从图片池选取）
 * - 指定浮动图 (floatingImages) + 随机浮动图 (randomFloatingCount)
 */

"use client";

import { useRef, useEffect } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import type { SceneConfig, FloatingSize, FloatingPosition } from "@/types/config";
import { IMAGES } from "@/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { GlassPanel } from "@/components/effects/GlassPanel";
import { allocImage, allocImages } from "@/lib/imageAllocator";

interface SceneRendererProps {
  config: SceneConfig;
}

/* ---- 浮动图片尺寸映射 ---- */
const sizeMap: Record<FloatingSize, string> = {
  small: "w-36 md:w-44",
  medium: "w-52 md:w-64",
  large: "w-72 md:w-96",
};

/* ---- 浮动图片位置类 ---- */
const positionMap: Record<string, string> = {
  "top-left": "top-20 left-6 md:left-12",
  "top-right": "top-20 right-6 md:right-12",
  "bottom-left": "bottom-28 left-6 md:left-12",
  "bottom-right": "bottom-28 right-6 md:right-12",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

const ALL_POSITIONS: FloatingPosition[] = [
  "top-left", "top-right", "bottom-left", "bottom-right",
];

const ALL_SIZES: FloatingSize[] = ["small", "medium"];

/* ---- 主组件 ---- */
export function SceneRenderer({ config }: SceneRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const prefersReduced = useReducedMotion();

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
      {/* 全屏背景图 */}
      {bgRef.current && (
        <div className="absolute inset-0 w-full h-full">
          <Image
            src={bgRef.current}
            alt="场景背景"
            fill
            className="object-cover"
            sizes="100vw"
            quality={85}
            priority
          />
        </div>
      )}

      {/* 无图片时的暗色后备 */}
      {!bgRef.current && (
        <div className="absolute inset-0 bg-black" />
      )}

      {/* 暗色渐变遮罩 */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

      {/* 浮动覆盖图 */}
      {allFloatingImages.map((fi, i) => (
        <FloatingImageCard
          key={`${fi.src}-${i}`}
          src={fi.src}
          alt={fi.alt}
          position={fi.position}
          size={fi.size ?? "medium"}
          delay={0.2 + i * 0.12}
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
          progress={0.5}
          isVisible={true}
        />
      )}
    </div>
  );
}

/* ---- 浮动图片卡片子组件 ---- */
function FloatingImageCard({
  src,
  alt,
  position,
  size,
  delay,
}: {
  src: string;
  alt: string;
  position: string;
  size: FloatingSize;
  delay: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 30, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.0,
          delay,
          ease: "power3.out",
        }
      );
    });

    return () => ctx.revert();
  }, [delay]);

  return (
    <div
      ref={cardRef}
      className={`absolute z-10 ${positionMap[position] ?? "bottom-right"} pointer-events-none`}
      style={{ opacity: 0 }}
    >
      <div
        className={`${sizeMap[size]} aspect-[4/3] relative rounded-xl overflow-hidden`}
        style={{
          boxShadow:
            "0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08), inset 0 0 0 1px rgba(255,255,255,0.06)",
        }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover"
          sizes={
            size === "small" ? "180px" : size === "medium" ? "280px" : "380px"
          }
          quality={80}
        />
        {/* 玻璃反光 */}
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
