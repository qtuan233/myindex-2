/**
 * Experience.tsx —— 网站体验主协调器
 *
 * 场景索引：0=Hero, 1~6=Scene, 7=Ending
 * 过渡：旧场景淡出 → 切换 → 新场景淡入
 */

"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import { gsap } from "@/lib/gsap";
import { SCENES } from "@/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { HeroScene } from "@/components/hero/HeroScene";
import { SceneRenderer } from "@/components/scenes/SceneRenderer";
import { EndingScene } from "@/components/ending/EndingScene";
import { ParticleField } from "@/components/effects/ParticleField";
import { AudioControl } from "@/components/ui/AudioControl";
import { SceneProgress } from "@/components/ui/SceneProgress";
import { NavButtons } from "@/components/ui/NavButtons";

/* ---- 常量 ---- */
export const SCENE_HERO = 0;
export const SCENE_FIRST = 1;
export const SCENE_COUNT = 6;
export const SCENE_ENDING = 7;

/* ---- Context ---- */
interface ExperienceContextValue {
  currentScene: number;
  isTransitioning: boolean;
  goToScene: (target: number) => void;
  goToNextScene: () => void;
  goToPrevScene: () => void;
  totalScenes: number;
}

const ExperienceContext = createContext<ExperienceContextValue>({
  currentScene: 0,
  isTransitioning: false,
  goToScene: () => {},
  goToNextScene: () => {},
  goToPrevScene: () => {},
  totalScenes: SCENE_COUNT,
});

export function useExperience(): ExperienceContextValue {
  return useContext(ExperienceContext);
}

/* ---- 渲染场景 ---- */
function renderScene(sceneId: number, onEnter?: () => void) {
  if (sceneId === SCENE_HERO) return <HeroScene onEnter={onEnter ?? (() => {})} />;
  if (sceneId >= SCENE_FIRST && sceneId <= SCENE_COUNT) {
    const cfg = SCENES[sceneId - 1];
    return <SceneRenderer key={cfg.id} config={cfg} />;
  }
  if (sceneId === SCENE_ENDING) return <EndingScene />;
  return null;
}

/* ---- 主组件 ---- */
export default function Experience() {
  const [currentScene, setCurrentScene] = useState(SCENE_HERO);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const prefersReduced = useReducedMotion();

  // 场景切换（淡出旧 → 切换 → 淡入新）
  const goToScene = useCallback(
    (target: number) => {
      if (target < SCENE_HERO || target > SCENE_ENDING) return;
      if (target === currentScene) return;
      if (isTransitioning) return;

      if (prefersReduced) {
        setCurrentScene(target);
        return;
      }

      setIsTransitioning(true);
      const container = containerRef.current;
      if (!container) {
        setCurrentScene(target);
        setIsTransitioning(false);
        return;
      }

      // 杀掉旧动画
      tlRef.current?.kill();

      const tl = gsap.timeline({
        onComplete: () => setIsTransitioning(false),
      });
      tlRef.current = tl;

      // 阶段 1：当前场景淡出（0.35s）
      tl.to(container, {
        opacity: 0,
        scale: 0.97,
        filter: "blur(3px)",
        duration: 0.35,
        ease: "power2.in",
      })

      // 阶段 2：切换 React 状态
      .call(() => setCurrentScene(target))

      // 阶段 3：新场景淡入（0.65s）
      .to(container, {
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
        duration: 0.65,
        ease: "power3.out",
      });
    },
    [currentScene, isTransitioning, prefersReduced]
  );

  const goToNextScene = useCallback(() => {
    if (currentScene < SCENE_ENDING) goToScene(currentScene + 1);
  }, [currentScene, goToScene]);

  const goToPrevScene = useCallback(() => {
    if (currentScene > SCENE_HERO) goToScene(currentScene - 1);
  }, [currentScene, goToScene]);

  // 键盘
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault(); goToNextScene();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault(); goToPrevScene();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [goToNextScene, goToPrevScene]);

  const ctx: ExperienceContextValue = {
    currentScene, isTransitioning,
    goToScene, goToNextScene, goToPrevScene,
    totalScenes: SCENE_COUNT,
  };

  return (
    <ExperienceContext.Provider value={ctx}>
      <div className="fixed inset-0 bg-black overflow-hidden">
        <ParticleField />

        {/* 场景层（GSAP 管理动画样式，React 不干预） */}
        <div ref={containerRef} className="absolute inset-0">
          {renderScene(
            currentScene,
            currentScene === SCENE_HERO ? goToNextScene : undefined
          )}
        </div>

        <NavButtons />
        <SceneProgress current={currentScene} total={SCENE_COUNT} isEnding={currentScene === SCENE_ENDING} />
        <AudioControl />
      </div>
    </ExperienceContext.Provider>
  );
}
