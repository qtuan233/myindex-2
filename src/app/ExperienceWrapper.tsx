/**
 * ExperienceWrapper —— 客户端组件
 *
 * 使用 next/dynamic 的 ssr: false 延迟加载 Experience，
 * 避免 GSAP / Three.js 在服务端渲染时报错。
 * 加入 ErrorBoundary 捕获渲染错误。
 */

"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

const Experience = dynamic(
  () => import("@/components/experience/Experience").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      /* 加载时的静默黑色屏幕 */
      <div className="fixed inset-0 bg-black" />
    ),
  }
);

export default function ExperienceWrapper() {
  return (
    <ErrorBoundary>
      <Experience />
    </ErrorBoundary>
  );
}
