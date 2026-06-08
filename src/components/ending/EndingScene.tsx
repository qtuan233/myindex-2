/**
 * EndingScene —— 结束场景（点击式切换版本）
 *
 * 最终的电影镜头：ending-image 背景 +
 * "Thank You For Visiting" / "See You Again" 缓慢淡入 +
 * 联系方式。
 * 不使用 ScrollTrigger，改为组件挂载时直接播放入场动画。
 */

"use client";

import { useRef, useEffect } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { SITE_CONFIG } from "@/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ContactInfo } from "@/components/ui/ContactInfo";
import { allocImage } from "@/lib/imageAllocator";

export function EndingScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLParagraphElement>(null);
  const line2Ref = useRef<HTMLParagraphElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 从全局分配器取一张不重复的图片
  const srcRef = useRef("");
  if (!srcRef.current) srcRef.current = allocImage();
  const imageSrc = srcRef.current;

  // 挂载时播放入场动画
  useEffect(() => {
    if (prefersReduced) {
      if (line1Ref.current) gsap.set(line1Ref.current, { opacity: 1 });
      if (line2Ref.current) gsap.set(line2Ref.current, { opacity: 0.5 });
      if (contactRef.current) gsap.set(contactRef.current, { opacity: 0.35 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.3 });

      // 第一行：缓慢淡入
      tl.fromTo(
        line1Ref.current,
        { opacity: 0, y: 20, filter: "blur(4px)" },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 2.5,
          ease: "power2.out",
        }
      )

      // 第二行：延迟后淡入
      .fromTo(
        line2Ref.current,
        { opacity: 0, y: 10 },
        {
          opacity: 0.5,
          y: 0,
          duration: 1.8,
          ease: "power2.out",
        },
        "-=1.0"
      )

      // 联系方式：最后出现
      .fromTo(
        contactRef.current,
        { opacity: 0 },
        {
          opacity: 0.35,
          duration: 1.5,
          ease: "power2.out",
        },
        "-=0.5"
      );
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
    >
      {/* 背景图片 */}
      <div className="absolute inset-0">
        <Image
          src={imageSrc || "/images/ending.jpg"}
          alt="结束场景"
          fill
          className="object-cover"
          sizes="100vw"
          quality={85}
          priority
        />
        {/* 加深遮罩 */}
        <div className="absolute inset-0 bg-black/50" />
      </div>

      {/* 文字内容 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className="text-center px-8">
          {/* 第一行 */}
          <h2
            ref={line1Ref}
            className="text-cinematic text-glow text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-6 opacity-0"
          >
            {SITE_CONFIG.ending.line1}
          </h2>

          {/* 第二行 */}
          <p
            ref={line2Ref}
            className="text-lg sm:text-xl md:text-2xl font-[200] tracking-[0.2em] opacity-0"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            {SITE_CONFIG.ending.line2}
          </p>

          {/* 联系方式 */}
          <div ref={contactRef} className="mt-16 opacity-0 pointer-events-auto">
            <ContactInfo />
          </div>
        </div>
      </div>
    </div>
  );
}
