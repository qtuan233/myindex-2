/**
 * EnterButton —— 玻璃态 ENTER 按钮
 *
 * 特性：
 * - 玻璃质感（backdrop-blur）
 * - Hover 时放大 + 发光
 * - 微弱的呼吸脉冲动画
 * - 点击后开始体验
 */

"use client";

import { useRef, useEffect } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface EnterButtonProps {
  onClick: () => void;
}

export function EnterButton({ onClick }: EnterButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  // 呼吸脉冲动画
  useEffect(() => {
    if (prefersReduced) return;
    if (!buttonRef.current) return;

    const ctx = gsap.context(() => {
      // 淡入
      gsap.fromTo(
        buttonRef.current,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 1.2,
          delay: 2.5,
          ease: "power3.out",
        }
      );

      // 呼吸脉冲
      gsap.to(buttonRef.current, {
        boxShadow:
          "0 0 20px rgba(255,255,255,0.2), 0 0 40px rgba(255,255,255,0.08)",
        duration: 2.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 3.5,
      });
    });

    return () => ctx.revert();
  }, [prefersReduced]);

  // Hover 交互
  const handleMouseEnter = () => {
    if (!buttonRef.current) return;
    gsap.to(buttonRef.current, {
      scale: 1.06,
      backgroundColor: "rgba(255,255,255,0.12)",
      boxShadow:
        "0 0 30px rgba(255,255,255,0.25), 0 0 60px rgba(255,255,255,0.1)",
      duration: 0.4,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = () => {
    if (!buttonRef.current) return;
    gsap.to(buttonRef.current, {
      scale: 1,
      backgroundColor: "rgba(255,255,255,0.04)",
      boxShadow:
        "0 0 20px rgba(255,255,255,0.2), 0 0 40px rgba(255,255,255,0.08)",
      duration: 0.4,
      ease: "power2.out",
    });
  };

  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="glass relative px-10 py-3 rounded-full cursor-pointer select-none
                 transition-colors duration-300"
      style={{
        opacity: 0,
        fontFamily: "inherit",
        fontWeight: 200,
        letterSpacing: "0.25em",
        fontSize: "0.85rem",
        color: "rgba(255,255,255,0.8)",
      }}
    >
      ENTER
    </button>
  );
}
