/**
 * WeatherIcon —— 右上角天气指示器
 *
 * 玻璃态胶囊按钮，显示天气图标 + 温度。
 * 点击弹出天气设置面板。
 * 无数据时显示 CloudOff 图标，不透明度降低。
 */

"use client";

import { useRef, useEffect, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Atmosphere } from "@/types/environment";
import { WeatherPanel } from "@/components/effects/WeatherPanel";
import { btnBaseStyle } from "@/lib/glassStyle";
import {
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  CloudRain,
  CloudDrizzle,
  CloudSnow,
  CloudFog,
  CloudLightning,
  CloudOff,
} from "lucide-react";

interface WeatherIconProps {
  atmosphere: Atmosphere | null;
  loading: boolean;
  onRefresh: () => void;
}

export function WeatherIcon({ atmosphere, loading, onRefresh }: WeatherIconProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();
  const [panelOpen, setPanelOpen] = useState(false);

  // 入场动画（仅 x 位移）
  useEffect(() => {
    if (prefersReduced) return;
    const el = btnRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { x: 20 }, { x: 0, duration: 0.5, delay: 0.3, ease: "power3.out" });
    });
    return () => ctx.revert();
  }, [prefersReduced]);

  const icon = selectIcon(atmosphere);
  const hasWeatherData = atmosphere && atmosphere.temperature !== 0;
  const tempText = hasWeatherData ? `${Math.round(atmosphere.temperature)}°` : "";
  const isReady = !loading && atmosphere !== null;

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setPanelOpen((v) => !v)}
        className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full select-none"
        style={{
          ...btnBaseStyle,
          cursor: "pointer",
          color: isReady ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.25)",
          transition: "color 3s ease",
        }}
        aria-label={panelOpen ? "关闭天气设置" : "打开天气设置"}
      >
        <span className="flex items-center justify-center w-4 h-4">{icon}</span>
        {tempText && (
          <span className="text-xs font-[200] tracking-[0.1em]">{tempText}</span>
        )}
      </button>

      <WeatherPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        onChange={() => onRefresh()}
      />
    </>
  );
}

/** 根据氛围选择图标 */
function selectIcon(atmosphere: Atmosphere | null): React.ReactNode {
  const size = 14;
  if (!atmosphere) return <CloudOff size={size} strokeWidth={1.5} />;
  const { weatherEffect, weatherCode, isDay } = atmosphere;
  switch (weatherEffect) {
    case "clear":
      if (weatherCode === 0) return isDay ? <Sun size={size} strokeWidth={1.5} /> : <Moon size={size} strokeWidth={1.5} />;
      return isDay ? <CloudSun size={size} strokeWidth={1.5} /> : <CloudMoon size={size} strokeWidth={1.5} />;
    case "rain":
      return (weatherCode >= 51 && weatherCode <= 57) ? <CloudDrizzle size={size} strokeWidth={1.5} /> : <CloudRain size={size} strokeWidth={1.5} />;
    case "snow":
      return <CloudSnow size={size} strokeWidth={1.5} />;
    case "fog":
      return <CloudFog size={size} strokeWidth={1.5} />;
    case "thunderstorm":
      return <CloudLightning size={size} strokeWidth={1.5} />;
    default:
      return isDay ? <Sun size={size} strokeWidth={1.5} /> : <Moon size={size} strokeWidth={1.5} />;
  }
}
