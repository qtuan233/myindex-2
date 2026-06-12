/**
 * ParticleField —— Three.js 浮动粒子系统
 *
 * 150-250 个柔和光点在屏幕中缓慢上浮，
 * 伴随微弱的正弦横向漂移。
 * 纯 Three.js 实现，不依赖 React Three Fiber。
 *
 * 设计克制：粒子数量少、不透明度低、
 * 暖白色调，营造安静的尘埃氛围。
 */

"use client";

import { useRef, useEffect } from "react";
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
  CanvasTexture,
  type WebGLRendererParameters,
} from "three";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/* ---- 配置 ---- */
const PARTICLE_COUNT = 180;
const DRIFT_SPEED = 0.15; // 上浮速度（像素/秒，在逻辑坐标系）
const WAVE_AMPLITUDE = 0.3; // 横向波动幅度
const WAVE_FREQUENCY = 0.5; // 横向波动频率

/**
 * 生成柔光圆点纹理（Canvas 绘制径向渐变）
 */
function createParticleTexture(): CanvasTexture {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, "rgba(255, 250, 240, 0.9)");
  gradient.addColorStop(0.2, "rgba(255, 248, 235, 0.6)");
  gradient.addColorStop(0.5, "rgba(255, 240, 220, 0.15)");
  gradient.addColorStop(1, "rgba(255, 235, 210, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function ParticleField() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;
    if (!containerRef.current) return;

    /* ---- WebGL 可用性检测 ---- */
    const testCanvas = document.createElement("canvas");
    const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
    if (!gl) {
      console.warn("[ParticleField] WebGL 不可用，跳过粒子渲染");
      return;
    }

    /* ---- 场景初始化 ---- */
    let renderer: WebGLRenderer | null = null;
    try {
      const scene = new Scene();

      // 正交相机（无透视变形）
      const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 5;

      // WebGL 渲染器
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      } as WebGLRendererParameters);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);

      const container = containerRef.current;
      container.appendChild(renderer.domElement);

    /* ---- 粒子几何体 ---- */
    const geometry = new BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);

    // 存储每个粒子的额外数据（用于动画计算）
    const particleData: Array<{
      baseX: number;
      baseY: number;
      speed: number;
      phase: number;
      size: number;
    }> = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const x = (Math.random() - 0.5) * 2; // -1 ~ 1 (NDC)
      const y = (Math.random() - 0.5) * 2;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.5; // Z 分层

      const size = 0.003 + Math.random() * 0.012;
      sizes[i] = size;

      particleData.push({
        baseX: x,
        baseY: y,
        speed: 0.03 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        size,
      });
    }

    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("size", new Float32BufferAttribute(sizes, 1));

    /* ---- 粒子材质 ---- */
    const texture = createParticleTexture();
    const material = new PointsMaterial({
      map: texture,
      size: 1,
      transparent: true,
      opacity: 0.5,
      blending: 2, // NormalBlending 但不完全遮挡
      depthWrite: false,
      color: 0xfff8e7,
    });

    const points = new Points(geometry, material);
    scene.add(points);

    /* ---- 响应式处理 ---- */
    const handleResize = () => {
      if (!renderer) return;
      const { innerWidth, innerHeight } = window;
      renderer.setSize(innerWidth, innerHeight);

      // 更新正交相机
      const aspect = innerWidth / innerHeight;
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    /* ---- 动画循环 ---- */
    let animFrameId: number;
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      animFrameId = requestAnimationFrame(animate);

      const delta = Math.min((currentTime - lastTime) / 1000, 0.1); // 防止大帧跳跃
      lastTime = currentTime;

      const posArray = geometry.attributes.position.array as Float32Array;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const data = particleData[i];
        const idx = i * 3;

        // Y 轴：缓慢上浮
        let newY = posArray[idx + 1] + data.speed * DRIFT_SPEED * delta;

        // 超出顶部 → 回到底部
        if (newY > 1.1) {
          newY = -1.1;
          posArray[idx] = (Math.random() - 0.5) * 2; // 新 X 位置
        }

        // X 轴：正弦波动
        const newX =
          data.baseX +
          Math.sin(currentTime * 0.001 * WAVE_FREQUENCY + data.phase) *
            WAVE_AMPLITUDE *
            0.3;

        posArray[idx] = newX;
        posArray[idx + 1] = newY;
      }

      geometry.attributes.position.needsUpdate = true;
      if (renderer) renderer.render(scene, camera);
    };

    animFrameId = requestAnimationFrame(animate);

    /* ---- 清理 ---- */
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener("resize", handleResize);
      if (renderer) {
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      geometry.dispose();
      material.dispose();
      texture.dispose();
    };
    } catch (err) {
      console.warn("[ParticleField] Three.js 初始化失败:", err);
      return () => {};
    }
  }, [prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0"
      style={{
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
