/**
 * SceneQuote —— 场景中的引用文字
 *
 * 场景进入后延迟淡入，
 * 薄字重、宽字距、低不透明度。
 */

"use client";

import { useRef, useEffect } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface SceneQuoteProps {
  text: string;
  /** 当前场景滚动进度 */
  progress: number;
  /** 是否已进入视口 */
  isVisible: boolean;
}

export function SceneQuote({ text, progress, isVisible }: SceneQuoteProps) {
  const quoteRef = useRef<HTMLParagraphElement>(null);
  const hasAnimatedRef = useRef(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) {
      if (quoteRef.current) {
        gsap.set(quoteRef.current, { opacity: 0.5 });
      }
      return;
    }
    if (!isVisible) return;
    if (hasAnimatedRef.current) return;
    if (!quoteRef.current) return;

    hasAnimatedRef.current = true;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        quoteRef.current,
        {
          opacity: 0,
          y: 20,
        },
        {
          opacity: 0.5,
          y: 0,
          duration: 1.4,
          delay: 0.6,
          ease: "power2.out",
        }
      );
    });

    return () => ctx.revert();
  }, [isVisible, prefersReduced]);

  return (
    <div className="absolute bottom-24 left-0 right-0 flex justify-center pointer-events-none z-10 px-8">
      <p
        ref={quoteRef}
        className="text-lg sm:text-xl md:text-2xl font-[200] tracking-[0.2em] text-center opacity-0"
        style={{ color: "rgba(255,255,255,0.5)" }}
      >
        {text}
      </p>
    </div>
  );
}
