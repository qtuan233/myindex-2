/**
 * ErrorBoundary —— React 渲染错误边界
 *
 * 捕获子组件渲染错误，显示降级 UI 而非白屏。
 * 同时将错误信息输出到 console 便于调试。
 */

"use client";

import { Component, type ReactNode } from "react";
import { btnBaseStyle } from "@/lib/glassStyle";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || String(error) };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("[ErrorBoundary] 渲染错误:", error);
    console.error("[ErrorBoundary] 组件栈:", info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/90">
          <div className="text-center px-8">
            <p className="text-sm font-[200] tracking-[0.2em] mb-4" style={{ color: "rgba(255,255,255,0.6)" }}>
              页面渲染出错
            </p>
            <p className="text-[11px] font-[200] tracking-[0.1em]" style={{ color: "rgba(255,255,255,0.3)" }}>
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-2 rounded-full text-sm font-[200] tracking-[0.15em]
                         hover:opacity-80 transition-all"
              style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.5)" }}
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
