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

import { ParticleField } from "@/components/effects/ParticleField";
import { SceneProgress } from "@/components/ui/SceneProgress";
import { NavButtons } from "@/components/ui/NavButtons";
import { ArchiveView } from "@/components/archive/ArchiveView";
import { LoginOverlay } from "@/components/auth/LoginOverlay";
import { Announcement } from "@/components/ui/Announcement";
import { useAuth } from "@/components/auth/AuthProvider";
import { LogIn, Upload } from "lucide-react";
import { UploadPanel } from "@/components/archive/UploadPanel";
import { ProfileView } from "@/components/user/ProfileView";
import type { ArchiveItem } from "@/types/config";
import { extendPool } from "@/lib/imageAllocator";
import { WeatherIcon } from "@/components/effects/WeatherIcon";
import { WeatherCanvas } from "@/components/effects/WeatherCanvas";
import { PointerAura } from "@/components/effects/PointerAura";
import type { AuraPosition } from "@/hooks/usePointerAura";
import { AtmosphereOverlay } from "@/components/effects/AtmosphereOverlay";
import { useEnvironment } from "@/hooks/useEnvironment";
import { btnBaseStyle } from "@/lib/glassStyle";

/* ---- 常量 ---- */
export const SCENE_HERO = 0;
export const SCENE_FIRST = 1;
export const SCENE_COUNT = 6;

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
function renderScene(
  sceneId: number,
  onEnter?: () => void,
  onEnterArchive?: (src: string) => void,
  onSwipeUp?: () => void,
  auraPosRef?: React.MutableRefObject<AuraPosition>,
) {
  if (sceneId === SCENE_HERO) return <HeroScene onEnter={onEnter ?? (() => {})} onSwipeUp={onSwipeUp} />;
  if (sceneId >= SCENE_FIRST && sceneId <= SCENE_COUNT) {
    const cfg = SCENES[sceneId - 1];
    return (
      <SceneRenderer
        key={cfg.id}
        config={cfg}
        onEnterArchive={onEnterArchive}
        auraPosRef={auraPosRef}
      />
    );
  }
  return null;
}

/* ---- 主组件 ---- */
export default function Experience() {
  const [currentScene, setCurrentScene] = useState(SCENE_HERO);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const prefersReduced = useReducedMotion();
  const { isLoggedIn, logout } = useAuth();
  const { atmosphere, loading: weatherLoading, refresh: refreshWeather } = useEnvironment();

  // 存档模式
  const [archiveImage, setArchiveImage] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showUpload, setShowUpload] = useState(false); // 上传面板
  const [showProfile, setShowProfile] = useState(false); // 用户画像
  const [loginToast, setLoginToast] = useState(false); // 登录成功提示
  const [logoutToast, setLogoutToast] = useState(false); // 退出登录提示
  const [toastText, setToastText] = useState(""); // 当前提示文字
  const toastRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 指针光环位置（PointerAura 写入，WeatherCanvas 读取）
  const auraPosRef = useRef<AuraPosition>({ x: 0, y: 0, visible: false });

  // 启动时拉取本地上传图片，合并到全局图片池参与场景轮播
  const poolLoadedRef = useRef(false);
  useEffect(() => {
    if (poolLoadedRef.current) return;
    poolLoadedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/images/pool");
        const data = (await res.json()) as string[];
        if (data && data.length > 0) {
          extendPool(data);
        }
      } catch { /* 静默失败，不影响本地图片池 */ }
    })();
  }, []);

  // Toast 入场/退场动画
  useEffect(() => {
    const el = toastRef.current;
    if (!el) return;
    if (!loginToast && !logoutToast) return;

    const ctx = gsap.context(() => {
      // 入场：从上方飘入 + 淡入
      gsap.fromTo(el,
        { opacity: 0, y: -12 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }
      );
    });
    return () => ctx.revert();
  }, [loginToast, logoutToast]);

  // 带动画的 toast 消失
  const dismissToast = () => {
    const el = toastRef.current;
    if (!el) {
      setLoginToast(false);
      setLogoutToast(false);
      return;
    }
    gsap.to(el, {
      opacity: 0, y: -8, duration: 0.35, ease: "power2.in",
      onComplete: () => {
        setLoginToast(false);
        setLogoutToast(false);
      },
    });
  };

  // 显示 toast（登录/退出通用）
  const showToast = (text: string) => {
    // 清除旧定时器，防止多次调用堆积
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastText(text);
    if (text === "登录成功") setLoginToast(true);
    else setLogoutToast(true);
    toastTimerRef.current = setTimeout(() => dismissToast(), 2000);
  };

  // 登录成功后自动关闭面板 + 跳转 Hero + 显示提示
  // 依赖仅 isLoggedIn：只在登录状态真正变化时触发，避免因其他状态变化重复执行
  const showLoginRef = useRef(showLogin);
  showLoginRef.current = showLogin;
  const currentSceneRef = useRef(currentScene);
  currentSceneRef.current = currentScene;

  // 进入存档（由 SceneRenderer 触发）
  const enterArchive = useCallback((imageSrc: string) => {
    // 先把场景缩小作为存档背景
    const container = containerRef.current;
    if (container && !prefersReduced) {
      gsap.to(container, {
        scale: 1.08,
        filter: "blur(4px)",
        duration: 0.5,
        ease: "power2.in",
      });
    }
    setArchiveImage(imageSrc);
  }, [prefersReduced]);

  // 退出存档
  const exitArchive = useCallback(() => {
    setArchiveImage(null);
    const container = containerRef.current;
    if (container && !prefersReduced) {
      gsap.to(container, {
        scale: 1,
        filter: "blur(0px)",
        duration: 0.5,
        ease: "power2.out",
      });
    }
  }, [prefersReduced]);

  // 场景切换（淡出旧 → 切换 → 淡入新）
  const goToScene = useCallback(
    (target: number) => {
      if (target < SCENE_HERO || target > SCENE_COUNT) return;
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

  // 供 useEffect 通过 ref 读取最新的 goToScene（避免依赖缺失）
  const goToSceneRef = useRef(goToScene);
  goToSceneRef.current = goToScene;

  // 登录成功 → 自动关闭面板 + 跳转 Hero + 显示提示
  useEffect(() => {
    if (isLoggedIn && showLoginRef.current) {
      setShowLogin(false);
      showToast("登录成功");
      if (currentSceneRef.current !== SCENE_HERO) {
        goToSceneRef.current(SCENE_HERO);
      }
    }
  }, [isLoggedIn]);

  const goToNextScene = useCallback(() => {
    if (currentScene === SCENE_HERO) goToScene(SCENE_FIRST);
    else if (currentScene < SCENE_COUNT) goToScene(currentScene + 1);
    else goToScene(SCENE_FIRST); // 场景6 → 场景1 无限循环
  }, [currentScene, goToScene]);

  const goToPrevScene = useCallback(() => {
    if (currentScene > SCENE_HERO) goToScene(currentScene - 1);
  }, [currentScene, goToScene]);

  // 退出登录 + 提示 + 跳转 Hero
  const handleLogout = useCallback(async () => {
    await logout();
    showToast("已退出登录");
    if (currentScene !== SCENE_HERO) {
      goToScene(SCENE_HERO);
    }
  }, [logout, currentScene, goToScene]);

  // 键盘
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      // 如果焦点在输入框中，不拦截方向键，让用户正常编辑文字
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
      if (isInput && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
        return; // 允许输入框中正常移动光标
      }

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

        {/* 天气粒子（雨/雪/雾） */}
        {atmosphere && atmosphere.weatherEffect !== "clear" && (
          <WeatherCanvas
            effect={atmosphere.weatherEffect}
            intensity={atmosphere.intensity}
            auraPosRef={auraPosRef}
          />
        )}

        {/* 指针光环（光标跟随柔光） */}
        {atmosphere && (
          <PointerAura auraPosRef={auraPosRef} atmosphere={atmosphere} />
        )}

        {/* 色彩分级叠加层（时间+天气） */}
        {atmosphere && <AtmosphereOverlay atmosphere={atmosphere} />}

        {/* 场景层（GSAP 管理动画样式，React 不干预） */}
        <div ref={containerRef} className="absolute inset-0">
          {renderScene(
            currentScene,
            currentScene === SCENE_HERO ? goToNextScene : undefined,
            enterArchive,
            isLoggedIn ? () => setShowProfile(true) : undefined,
            auraPosRef,
          )}
        </div>

        {/* 登录/退出提示（GSAP 动画） */}
        {(loginToast || logoutToast) && (
          <div ref={toastRef} className="fixed top-20 left-1/2 -translate-x-1/2 z-[150] pointer-events-none">
            <div
              className="px-6 py-2.5 rounded-full text-xs font-[200] tracking-[0.15em]"
              style={{
                color: "rgba(255,255,255,0.85)",
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 100%)",
                backdropFilter: "blur(20px) saturate(200%)",
                WebkitBackdropFilter: "blur(20px) saturate(200%)",
                boxShadow:
                  "0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              {toastText}
            </div>
          </div>
        )}

        {/* 首次访问公告栏 */}
        <Announcement />

        {/* 右上角天气指示器 */}
        <WeatherIcon atmosphere={atmosphere} loading={weatherLoading} onRefresh={refreshWeather} />

        {/* 左上角按钮组：登录/退出 + 上传图片 */}
        <div className="fixed top-4 left-4 z-50 flex items-center gap-2">
          {isLoggedIn ? (
            <>
              <button
                onClick={handleLogout}
                className="px-5 py-3 rounded-full text-xs font-[200] tracking-[0.15em]
                           opacity-40 hover:opacity-80 transition-all duration-300"
                style={{
                  ...btnBaseStyle,
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                退出登录
              </button>
              <button
                onClick={() => setShowUpload(true)}
                className="px-5 py-3 rounded-full text-xs font-[200] tracking-[0.15em]
                           opacity-45 hover:opacity-80 transition-all duration-300 flex items-center gap-1.5"
                style={{
                  ...btnBaseStyle,
                  color: "rgba(255,255,255,0.55)",
                }}
              >
                <Upload size={12} />
                上传
              </button>
            </>
          ) : (
            <button
              onClick={() => setShowLogin(true)}
              className="px-5 py-3 rounded-full text-xs font-[200] tracking-[0.15em]
                         opacity-45 hover:opacity-80 transition-all duration-300 flex items-center gap-1.5"
              style={{
                ...btnBaseStyle,
                color: "rgba(255,255,255,0.55)",
              }}
            >
              <LogIn size={12} />
              登录
            </button>
          )}
        </div>

        {/* 存档模式覆盖层 */}
        {archiveImage && (
          <ArchiveView
            imageSrc={archiveImage}
            onClose={exitArchive}
            onLogin={() => setShowLogin(true)}
          />
        )}

        {/* 登录覆盖层 */}
        {showLogin && (
          <LoginOverlay onClose={() => setShowLogin(false)} />
        )}

        {/* 上传覆盖层 */}
        {showUpload && (
          <UploadPanel
            onClose={() => setShowUpload(false)}
            onCreated={(item: ArchiveItem) => {
              setShowUpload(false);
              extendPool([item.storage_path]);
              showToast("图片已上传");
            }}
          />
        )}

        {/* 用户画像覆盖层 */}
        {showProfile && (
          <ProfileView onClose={() => setShowProfile(false)} />
        )}

        <NavButtons />
        <SceneProgress current={currentScene} />
      </div>
    </ExperienceContext.Provider>
  );
}
