/**
 * HeroBackground —— 全屏背景图片 + Ken Burns 动画
 *
 * 使用 next/image 的 fill 模式，
 * GSAP 驱动 30 秒缓入缓出缩放循环。
 */

"use client";

import { useRef, useEffect } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { allocImage } from "@/lib/imageAllocator";

export function HeroBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 从全局分配器取一张不重复的图片（useRef 防 Strict Mode 重复调用）
  const srcRef = useRef("");
  if (!srcRef.current) srcRef.current = allocImage();
  const imageSrc = srcRef.current;

  useEffect(() => {
    if (prefersReduced) return;
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(containerRef.current, {
        scale: 1.06,
        duration: 30,
        repeat: -1,
        yoyo: true,
        ease: "none",
      });
    });

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full"
      style={{
        // 初始轻微放大，给 zoom in/out 留空间
        transform: "scale(1.0)",
        willChange: "transform",
      }}
    >
      {/* 用户上传的图片用原生 img */}
      {imageSrc.startsWith("/uploads/") ? (
        <img
          src={imageSrc}
          alt="Hero 背景"
          className="w-full h-full object-cover"
        />
      ) : (
        <Image
          src={imageSrc || "/images/hero.jpg"}
          alt="Hero 背景"
          fill
          className="object-cover"
          priority
          sizes="100vw"
          quality={90}
        />
      )}

      {/* 微妙的暗色叠加层 */}
      <div className="absolute inset-0 bg-black/25" />
    </div>
  );
}
