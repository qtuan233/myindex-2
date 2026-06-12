/**
 * WeatherCanvas —— 天气粒子画布
 *
 * 使用 2D Canvas API 绘制雨、雪、雾粒子。
 * 参考 ParticleField.tsx 的 Canvas 生命周期模式：
 * - useRef 持有 canvas 引用
 * - useEffect 管理 rAF 循环和 cleanup
 * - 响应窗口 resize
 *
 * z-index: 5（高于粒子，低于色彩叠加层）。
 * 无数据或晴时返回 null。
 */

"use client";

import { useRef, useEffect } from "react";
import type { AtmosphereEffect, AtmosphereIntensity } from "@/types/environment";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { AuraPosition } from "@/hooks/usePointerAura";

interface WeatherCanvasProps {
  effect: AtmosphereEffect;
  intensity: AtmosphereIntensity;
  /** 指针光环位置引用（用于粒子响应） */
  auraPosRef?: React.MutableRefObject<AuraPosition> | null;
}

/* ---- 粒子数量 ---- */
const COUNTS: Record<AtmosphereIntensity, number> = {
  light: 80,
  medium: 200,
  heavy: 400,
};

/* ---- 雨参数 ---- */
const RAIN_SPEED: Record<AtmosphereIntensity, { min: number; max: number }> = {
  light:  { min: 300, max: 500 },
  medium: { min: 400, max: 700 },
  heavy:  { min: 500, max: 900 },
};

/* ---- 雪参数 ---- */
const SNOW_SPEED: Record<AtmosphereIntensity, { min: number; max: number }> = {
  light:  { min: 20, max: 40 },
  medium: { min: 30, max: 60 },
  heavy:  { min: 40, max: 80 },
};

const SNOW_COUNTS: Record<AtmosphereIntensity, number> = {
  light: 40,
  medium: 100,
  heavy: 200,
};

/* ---- 雾参数 ---- */
const FOG_COUNTS: Record<AtmosphereIntensity, number> = {
  light: 8,
  medium: 15,
  heavy: 25,
};

/* ---- 粒子接口 ---- */
interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  opacity: number;
}

interface SnowFlake {
  x: number;
  y: number;
  speed: number;
  radius: number;
  wobble: number;   // 相位偏移
  wobbleAmp: number; // 摆动幅度
  opacity: number;
}

interface FogPatch {
  x: number;
  y: number;
  radius: number;
  speed: number;
  opacity: number;
}

export function WeatherCanvas({ effect, intensity, auraPosRef }: WeatherCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const prefersReduced = useReducedMotion();
  // DPR 缓存（draw 循环通过 ref 读取，避免闭包过期）
  const dprRef = useRef<number>(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
  // 组件是否已卸载（防止 rAF 泄漏）
  const mountedRef = useRef(true);

  // 雷暴闪白状态
  const flashRef = useRef<{ active: boolean; start: number }>({
    active: false,
    start: 0,
  });

  useEffect(() => {
    if (prefersReduced) return;
    if (effect === "clear") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    mountedRef.current = true;
    const dpr = dprRef.current;

    // 尺寸初始化
    const resize = () => {
      const dprNow = window.devicePixelRatio || 1;
      dprRef.current = dprNow;
      canvas.width = window.innerWidth * dprNow;
      canvas.height = window.innerHeight * dprNow;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener("resize", resize);

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    // 初始化粒子
    let particles: (RainDrop | SnowFlake | FogPatch)[] = [];

    if (effect === "rain" || effect === "thunderstorm") {
      const count = COUNTS[intensity];
      particles = Array.from({ length: count }, (): RainDrop => ({
        x: Math.random() * W(),
        y: Math.random() * H(),
        speed: RAIN_SPEED[intensity].min + Math.random() * (RAIN_SPEED[intensity].max - RAIN_SPEED[intensity].min),
        length: 12 + Math.random() * 18,
        opacity: 0.15 + Math.random() * 0.3,
      }));
    } else if (effect === "snow") {
      const count = SNOW_COUNTS[intensity];
      particles = Array.from({ length: count }, (): SnowFlake => ({
        x: Math.random() * W(),
        y: Math.random() * H(),
        speed: SNOW_SPEED[intensity].min + Math.random() * (SNOW_SPEED[intensity].max - SNOW_SPEED[intensity].min),
        radius: 1.5 + Math.random() * 3,
        wobble: Math.random() * Math.PI * 2,
        wobbleAmp: 0.5 + Math.random() * 1.5,
        opacity: 0.2 + Math.random() * 0.4,
      }));
    } else if (effect === "fog") {
      const count = FOG_COUNTS[intensity];
      particles = Array.from({ length: count }, (): FogPatch => ({
        x: Math.random() * W(),
        y: Math.random() * H(),
        radius: 120 + Math.random() * 200,
        speed: 5 + Math.random() * 15,
        opacity: 0.04 + Math.random() * 0.08,
      }));
    }

    // 动画循环
    const draw = (timestamp: number) => {
      // 组件已卸载 → 停止绘制（防御性检查，防止 rAF 泄漏）
      if (!mountedRef.current) return;

      const currentDpr = dprRef.current;
      // 正确设置 DPR 变换：所有 CSS 坐标自动 × DPR 映射到物理像素
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const w = W();
      const h = H();

      // 读取指针光环位置（每帧一次，避免重复读取 ref）
      const auraActive = auraPosRef?.current?.visible ?? false;
      const auraX = auraPosRef?.current?.x ?? 0;
      const auraY = auraPosRef?.current?.y ?? 0;
      const AURA_RADIUS = 150;

      if (effect === "rain" || effect === "thunderstorm") {
        // ---- 雨滴 ----
        for (const p of particles as RainDrop[]) {
          // 光环响应：雨滴轻柔推开（横向力为主）
          if (auraActive) {
            const dx = p.x - auraX;
            const dy = p.y - auraY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < AURA_RADIUS && dist > 1) {
              const force = 0.3 * (1 - dist / AURA_RADIUS);
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force * 0.4;
            }
          }

          ctx.strokeStyle = `rgba(200,220,255,${p.opacity})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const wind = 2;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + wind, p.y + p.length);
          ctx.stroke();

          p.y += p.speed * 0.016;
          p.x += wind * 0.016;

          if (p.y > h + p.length) {
            p.y = -p.length;
            p.x = Math.random() * w;
          }
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
        }

        // 雷暴闪白
        if (effect === "thunderstorm") {
          const now = Date.now();
          const elapsed = now - flashRef.current.start;

          if (!flashRef.current.active && Math.random() < 0.003) {
            flashRef.current.active = true;
            flashRef.current.start = now;
          }

          if (flashRef.current.active) {
            const alpha = elapsed < 150 ? 0.12 : Math.max(0, 0.12 - (elapsed - 150) / 500 * 0.12);
            if (alpha > 0) {
              ctx.fillStyle = `rgba(255,255,255,${alpha})`;
              ctx.fillRect(0, 0, w, h);
            } else {
              flashRef.current.active = false;
            }
          }
        }
      } else if (effect === "snow") {
        // ---- 雪花 ----
        for (const p of particles as SnowFlake[]) {
          // 光环响应：雪花轻柔飘离（温暖感）
          if (auraActive) {
            const dx = p.x - auraX;
            const dy = p.y - auraY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < AURA_RADIUS && dist > 1) {
              const force = 0.15 * (1 - dist / AURA_RADIUS);
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          ctx.fillStyle = `rgba(255,255,250,${p.opacity})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();

          p.y += p.speed * 0.016;
          p.x += Math.sin(p.wobble + timestamp * 0.001) * p.wobbleAmp;

          if (p.y > h + p.radius) {
            p.y = -p.radius;
            p.x = Math.random() * w;
          }
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
        }
      } else if (effect === "fog") {
        // ---- 雾斑 ----
        for (const p of particles as FogPatch[]) {
          // 光环响应：雾斑在光环附近变透明（拨开迷雾）
          let displayOpacity = p.opacity;
          if (auraActive) {
            const dx = p.x - auraX;
            const dy = p.y - auraY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < AURA_RADIUS) {
              // 透明度从 10%（中心）到 100%（半径边缘）线性过渡
              displayOpacity *= Math.max(0.1, dist / AURA_RADIUS);
            }
          }

          const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          gradient.addColorStop(0, `rgba(210,215,225,${displayOpacity})`);
          gradient.addColorStop(1, "rgba(210,215,225,0)");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();

          p.x += p.speed * 0.016;
          p.y += Math.sin(timestamp * 0.0003 + p.x * 0.01) * 0.3;

          if (p.x > w + p.radius) p.x = -p.radius;
          if (p.y > h + p.radius) p.y = -p.radius;
          if (p.y < -p.radius) p.y = h + p.radius;
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);

    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      // 清空画布，消除残留
      canvas.width = canvas.width;
    };
  }, [effect, intensity, prefersReduced]);

  if (prefersReduced || effect === "clear") return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[5] pointer-events-none"
      aria-hidden="true"
    />
  );
}
