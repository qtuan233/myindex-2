/**
 * AudioControl —— 环境音乐控制
 *
 * 固定在右下角的圆形玻璃按钮。
 * 默认静音，点击后播放 / 暂停环境音乐。
 * 首次点击时创建 AudioContext（满足浏览器自动播放策略）。
 */

"use client";

import { useRef, useEffect, useState } from "react";
import { gsap } from "@/lib/gsap";
import { SITE_CONFIG } from "@/config";
import { Volume2, VolumeX } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function AudioControl() {
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  // 创建 Audio 元素
  useEffect(() => {
    if (prefersReduced) return;

    const audio = new Audio(SITE_CONFIG.audioPath);
    audio.loop = true;
    audio.volume = 0.15;
    audio.preload = "none";
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, [prefersReduced]);

  // 按钮淡入动画
  useEffect(() => {
    if (!buttonRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        buttonRef.current,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 1.0,
          delay: 4.0,
          ease: "power2.out",
        }
      );
    });

    return () => ctx.revert();
  }, []);

  const handleToggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (!isPlaying) {
        // 首次播放（需要用户手势）
        await audio.play();
        setIsPlaying(true);
        setIsMuted(false);
      } else if (isMuted) {
        audio.muted = false;
        setIsMuted(false);
      } else {
        audio.muted = true;
        setIsMuted(true);
      }
    } catch {
      // 音频文件不存在或加载失败，静默忽略
    }
  };

  if (prefersReduced) return null;

  return (
    <button
      ref={buttonRef}
      onClick={handleToggle}
      className="glass fixed bottom-6 right-6 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer opacity-0 hover:scale-110 transition-transform duration-300"
      style={{ zIndex: 50 }}
      aria-label={isMuted ? "开启音乐" : "关闭音乐"}
    >
      {isMuted ? (
        <VolumeX size={16} className="opacity-50" />
      ) : (
        <Volume2 size={16} className="opacity-70" />
      )}
    </button>
  );
}
