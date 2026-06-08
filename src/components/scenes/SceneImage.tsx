/**
 * SceneImage —— 场景背景图片 + 视差效果
 *
 * 进入场景时图片从模糊渐渐清晰，
 * 随滚动产生微弱的视差 Y 轴偏移。
 */

"use client";

import { useRef, useEffect, useMemo } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface SceneImageProps {
  src: string;
  alt: string;
  /** 当前场景的滚动进度 0-1 */
  progress: number;
  /** 场景是否已进入视口 */
  isVisible: boolean;
}

export function SceneImage({
  src,
  alt,
  progress,
  isVisible,
}: SceneImageProps) {
  const imageWrapperRef = useRef<HTMLDivElement>(null);
  const imageInnerRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);
  const prefersReduced = useReducedMotion();

  // 入场动画：blur → sharp
  useEffect(() => {
    if (prefersReduced) return;
    if (!isVisible) return;
    if (hasAnimatedRef.current) return;
    if (!imageInnerRef.current) return;

    hasAnimatedRef.current = true;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        imageInnerRef.current,
        {
          filter: "blur(6px)",
          scale: 1.08,
        },
        {
          filter: "blur(0px)",
          scale: 1.0,
          duration: 1.6,
          ease: "power2.out",
        }
      );
    });

    return () => ctx.revert();
  }, [isVisible, prefersReduced]);

  // 视差 Y 轴偏移（跟随进度变化）
  const parallaxY = useMemo(() => {
    if (prefersReduced) return "0%";
    // 进度 0 → 顶部，进度 1 → 底部
    // 产生 -4% 到 +4% 的 Y 轴偏移
    const offset = (progress - 0.5) * -8;
    return `${offset}%`;
  }, [progress, prefersReduced]);

  return (
    <div
      ref={imageWrapperRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
    >
      <div
        ref={imageInnerRef}
        className="absolute inset-0 w-full h-full"
        style={{
          transform: `translateY(${parallaxY})`,
          willChange: "transform, filter",
        }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover"
          sizes="100vw"
          quality={85}
          loading="lazy"
        />
      </div>
    </div>
  );
}
