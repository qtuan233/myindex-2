/**
 * HeroTitle —— 标题逐字揭示动画
 *
 * 将标题字符串拆分为独立字符，
 * 每个字符从模糊+偏移状态渐入，
 * 全部揭示后播放副标题淡入。
 *
 * 标题根据登录状态动态变化：
 * - 已登录 → 显示用户名
 * - 游客   → 随机显示"欢迎"或"你好"
 */

"use client";

import { useRef, useEffect, useLayoutEffect, useState, useMemo } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuth } from "@/components/auth/AuthProvider";

interface HeroTitleProps {
  title: string;
  subtitle: string;
}

/** 随机选择问候语 */
const GREETINGS = ["欢迎", "你好"];

export function HeroTitle({ title: _title, subtitle }: HeroTitleProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [chars, setChars] = useState<string[]>([]);
  const prefersReduced = useReducedMotion();
  const { user, isLoggedIn } = useAuth();

  // 动态标题：登录 → 用户名 | 游客 → 随机问候语
  const title = useMemo(() => {
    if (isLoggedIn && user) {
      return user.username || user.email?.split("@")[0] || _title;
    }
    // 游客：随机选择（组件挂载时确定，不会反复变化）
    return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  }, [isLoggedIn, user]);

  // 对应的副标题：登录 → 原始副标题 | 游客 → 空或保持
  const displaySubtitle = isLoggedIn ? subtitle : "";

  // 在客户端拆分字符（避免 SSR 水合不匹配）
  useLayoutEffect(() => {
    setChars(title.split(""));
  }, [title]);

  // GSAP 动画
  useEffect(() => {
    if (chars.length === 0) return;
    if (!titleRef.current || !subtitleRef.current) return;

    const ctx = gsap.context(() => {
      const charElements = titleRef.current!.querySelectorAll(".char");

      if (prefersReduced) {
        // 无动画：直接显示
        gsap.set(charElements, { opacity: 1, y: 0, filter: "blur(0px)" });
        gsap.set(subtitleRef.current, { opacity: 1 });
        return;
      }

      // 构建时间线
      const tl = gsap.timeline({ delay: 0.5 });

      // 标题字符逐字出现
      tl.fromTo(
        charElements,
        {
          opacity: 0,
          y: 30,
          filter: "blur(8px)",
        },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
        }
      )

      // 副标题淡入
      tl.fromTo(
        subtitleRef.current,
        { opacity: 0, y: 10 },
        {
          opacity: 0.6,
          y: 0,
          duration: 1.2,
          ease: "power2.out",
        },
        "-=0.3" // 与最后几个字符重叠
      );
    });

    return () => ctx.revert();
  }, [chars, prefersReduced]);

  return (
    <div ref={containerRef} className="text-center select-none">
      {/* 主标题 */}
      <h1
        ref={titleRef}
        className="text-cinematic text-glow text-6xl sm:text-7xl md:text-8xl lg:text-9xl"
      >
        {chars.map((char, i) => (
          <span
            key={i}
            className="char inline-block"
            style={{
              opacity: 0,
              // 保持字符间距，即使在 inline-block 模式下
              letterSpacing: "0.05em",
            }}
          >
            {char === " " ? " " : char}
          </span>
        ))}
      </h1>

      {/* 副标题 */}
      <p
        ref={subtitleRef}
        className="mt-6 text-base sm:text-lg md:text-xl font-[200] tracking-[0.3em] opacity-0"
        style={{ color: "rgba(255,255,255,0.6)" }}
      >
        {displaySubtitle}
      </p>
    </div>
  );
}
