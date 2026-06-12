/**
 * WeatherPanel —— 天气设置面板
 *
 * 点击右上角天气图标后弹出，支持：
 * - 同步天气模式（跟随 API 实时数据）
 * - 手动选择模式（自定义天气效果 + 强度 + 时段）
 *
 * 设置通过 localStorage 持久化，跨会话保留。
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type {
  AtmosphereEffect,
  AtmosphereIntensity,
  TimeOfDay,
  WeatherMode,
  WeatherOverride,
} from "@/types/environment";
import { getWeatherOverride, setWeatherOverride } from "@/lib/weather";
import { btnBaseStyle } from "@/lib/glassStyle";
import {
  Sun,
  CloudRain,
  CloudSnow,
  CloudFog,
  CloudLightning,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface WeatherPanelProps {
  open: boolean;
  onClose: () => void;
  onChange: () => void; // 通知父组件刷新
}

/* ---- 选项定义 ---- */

const EFFECTS: { key: AtmosphereEffect; label: string; icon: React.ReactNode }[] = [
  { key: "clear",        label: "晴",   icon: <Sun size={16} strokeWidth={1.5} /> },
  { key: "rain",         label: "雨",   icon: <CloudRain size={16} strokeWidth={1.5} /> },
  { key: "snow",         label: "雪",   icon: <CloudSnow size={16} strokeWidth={1.5} /> },
  { key: "fog",          label: "雾",   icon: <CloudFog size={16} strokeWidth={1.5} /> },
  { key: "thunderstorm", label: "雷暴", icon: <CloudLightning size={16} strokeWidth={1.5} /> },
];

const INTENSITIES: { key: AtmosphereIntensity; label: string }[] = [
  { key: "light",  label: "轻" },
  { key: "medium", label: "中" },
  { key: "heavy",  label: "强" },
];

const TIMES: { key: TimeOfDay; label: string }[] = [
  { key: "night",   label: "夜" },
  { key: "dawn",    label: "黎" },
  { key: "day",     label: "昼" },
  { key: "dusk",    label: "昏" },
  { key: "evening", label: "暮" },
];

/* ---- 玻璃样式 ---- */

const glassBg = {
  background: "linear-gradient(180deg, rgba(20,20,30,0.92) 0%, rgba(15,15,25,0.95) 100%)",
  backdropFilter: "blur(32px) saturate(200%)",
  WebkitBackdropFilter: "blur(32px) saturate(200%)",
  boxShadow: "0 8px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.08)",
};

const chipLayout = {
  display: "flex",
  alignItems: "center",
  gap: 4,
  padding: "4px 10px",
  borderRadius: 20,
  fontSize: 12,
  fontWeight: 300,
  cursor: "pointer",
  transition: "all 0.2s ease",
  userSelect: "none",
} as const;

/* ---- 组件 ---- */

export function WeatherPanel({ open, onClose, onChange }: WeatherPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 当前覆盖配置
  const [override, setOverride] = useState<WeatherOverride>(() => {
    const saved = getWeatherOverride();
    return saved ?? {
      mode: "sync",
      effect: "clear",
      intensity: "light",
    };
  });

  const mode = override.mode;
  const isManual = mode === "manual";

  // 入场/退场动画
  useEffect(() => {
    if (!panelRef.current) return;
    if (prefersReduced) return;

    if (open) {
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: -8, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out" }
      );
    }
  }, [open, prefersReduced]);

  // Esc 关闭
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // 持久化并通知
  const commit = useCallback(
    (next: WeatherOverride) => {
      setOverride(next);
      setWeatherOverride(next);
      onChange();
    },
    [onChange]
  );

  if (!open) return null;

  return (
    <>
      {/* 点击外部关闭的遮罩 */}
      <div
        className="fixed inset-0 z-[52]"
        onClick={onClose}
      />

      {/* 面板 */}
      <div
        ref={panelRef}
        className="fixed top-16 right-4 z-[53] w-[260px] rounded-2xl p-4 select-none"
        style={glassBg}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ---- 关闭按钮 ---- */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 flex items-center justify-center w-6 h-6 rounded-full"
          style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.4)", cursor: "pointer" }}
        >
          <X size={12} strokeWidth={1.5} />
        </button>

        {/* ---- 模式切换 ---- */}
        <div className="flex rounded-full p-0.5 mb-4" style={{ background: "rgba(255,255,255,0.06)" }}>
          {(["sync", "manual"] as WeatherMode[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                const current = getWeatherOverride() ?? override;
                commit({ ...current, mode: m });
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-[300] tracking-wider transition-all duration-200"
              style={{
                ...(mode === m ? btnBaseStyle : {}),
                cursor: "pointer",
                color: mode === m ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.35)",
                background: mode === m ? btnBaseStyle.background : "transparent",
                border: mode === m ? btnBaseStyle.border : "1px solid transparent",
              }}
            >
              {m === "sync" ? (
                <RefreshCw size={10} strokeWidth={1.5} />
              ) : (
                <SlidersHorizontal size={10} strokeWidth={1.5} />
              )}
              {m === "sync" ? "同步天气" : "手动选择"}
            </button>
          ))}
        </div>

        {/* ---- 手动模式选项 ---- */}
        {isManual && (
          <div className="space-y-3">
            {/* 天气效果 */}
            <div>
              <div className="text-[11px] font-[300] tracking-widest mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                天气效果
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EFFECTS.map((eff) => (
                  <button
                    key={eff.key}
                    onClick={() => commit({ ...override, effect: eff.key })}
                    style={
                      override.effect === eff.key
                        ? { ...btnBaseStyle, ...chipLayout, color: "rgba(255,255,255,0.9)", border: "1px solid rgba(255,255,255,0.15)" }
                        : { ...btnBaseStyle, ...chipLayout, color: "rgba(255,255,255,0.5)", border: "1px solid transparent" }
                    }
                  >
                    {eff.icon}
                    <span>{eff.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 强度 */}
            <div>
              <div className="text-[11px] font-[300] tracking-widest mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                强度
              </div>
              <div className="flex gap-1.5">
                {INTENSITIES.map((int) => (
                  <button
                    key={int.key}
                    onClick={() => commit({ ...override, intensity: int.key })}
                   style={
                      override.intensity === int.key
                        ? { ...btnBaseStyle, ...chipLayout, color: "rgba(255,255,255,0.9)", border: "1px solid rgba(255,255,255,0.15)" }
                        : { ...btnBaseStyle, ...chipLayout, color: "rgba(255,255,255,0.5)", border: "1px solid transparent" }
                    }
                  >
                    {int.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 时段（可选） */}
            <div>
              <div className="text-[11px] font-[300] tracking-widest mb-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                时段 · <span style={{ color: "rgba(255,255,255,0.2)" }}>默认跟随系统</span>
              </div>
              <div className="flex gap-1">
                {TIMES.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => {
                      const next = { ...override, timeOfDay: t.key };
                      commit(next);
                    }}
                    style={
                      override.timeOfDay === t.key
                        ? { ...btnBaseStyle, ...chipLayout, minWidth: 0, padding: "4px 6px", justifyContent: "center", color: "rgba(255,255,255,0.9)", border: "1px solid rgba(255,255,255,0.15)" }
                        : { ...btnBaseStyle, ...chipLayout, minWidth: 0, padding: "4px 6px", justifyContent: "center", color: "rgba(255,255,255,0.5)", border: "1px solid transparent" }
                    }
                  >
                    {t.label}
                  </button>
                ))}
                {/* 取消时段选择按钮 */}
                {override.timeOfDay && (
                  <button
                    onClick={() => {
                      const { timeOfDay: _, ...rest } = override;
                      commit(rest as WeatherOverride);
                    }}
                    style={{
                      ...btnBaseStyle,
                      ...chipLayout,
                      minWidth: 0,
                      padding: "4px 6px",
                      color: "rgba(255,255,255,0.25)",
                    }}
                    title="跟随系统时间"
                  >
                    ↺
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---- 同步模式提示 ---- */}
        {!isManual && (
          <div className="text-center py-2">
            <span className="text-xs font-[200] tracking-wider" style={{ color: "rgba(255,255,255,0.25)" }}>
              实时获取当地天气数据
            </span>
          </div>
        )}
      </div>
    </>
  );
}
