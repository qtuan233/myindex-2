/**
 * SceneContainer —— 100vh 场景容器
 *
 * 每个场景是一个完整的视口高度。
 * 使用 GSAP ScrollTrigger 追踪滚动进度，
 * 并通过 onProgress 回调将进度传递给子组件。
 */

"use client";

import {
  useRef,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import type { SceneConfig } from "@/types/config";
import { IMAGES } from "@/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SceneImage } from "./SceneImage";
import { SceneQuote } from "./SceneQuote";
import { GlassPanel } from "@/components/effects/GlassPanel";

interface SceneContainerProps {
  config: SceneConfig;
}

export function SceneContainer({ config }: SceneContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [isEntered, setIsEntered] = useState(false);
  const prefersReduced = useReducedMotion();

  const image = config.imageSlot ? IMAGES[config.imageSlot] : IMAGES.scene01;

  useEffect(() => {
    if (prefersReduced) {
      setIsEntered(true);
      return;
    }
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top bottom",
        end: "bottom top",
        onEnter: () => {
          setIsEntered(true);
        },
        onEnterBack: () => {
          setIsEntered(true);
        },
        onUpdate: (self) => {
          // self.progress: 0 = top of scene at bottom of viewport
          //                1 = bottom of scene at top of viewport
          setSceneProgress(self.progress);
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      ref={containerRef}
      id={config.id}
      className="scene-container relative h-screen w-full overflow-hidden"
    >
      {/* 场景图片 */}
      <SceneImage
        src={image.src}
        alt={image.alt}
        progress={sceneProgress}
        isVisible={isEntered}
      />

      {/* 暗色渐变遮罩（让文字可读） */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

      {/* 引用文字 */}
      {config.quote && (
        <SceneQuote text={config.quote} progress={sceneProgress} isVisible={isEntered} />
      )}

      {/* 玻璃面板 */}
      {config.glassPanel && (
        <GlassPanel
          text={config.glassPanel.text}
          position={config.glassPanel.position}
          progress={sceneProgress}
          isVisible={isEntered}
        />
      )}
    </section>
  );
}
