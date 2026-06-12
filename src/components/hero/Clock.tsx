/**
 * Clock —— Hero 页实时时钟
 *
 * 仅已登录用户可见，精确到秒。
 * 时钟下方显示用户 ID。
 * 未登录时返回 null。
 */

"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

export function Clock() {
  const { user, isLoggedIn } = useAuth();
  const [time, setTime] = useState("");

  useEffect(() => {
    if (!isLoggedIn) return;

    const update = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      const s = String(now.getSeconds()).padStart(2, "0");
      setTime(`${h}:${m}:${s}`);
    };

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [isLoggedIn]);

  if (!isLoggedIn) return null;

  return (
    <div className="flex flex-col items-center select-none pointer-events-none mt-10">
      {/* 时钟 —— iOS 毛玻璃文字 */}
      <p
        className="text-4xl sm:text-5xl md:text-6xl font-[300] tracking-[0.15em] tabular-nums"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.45) 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          textShadow:
            "0 1px 2px rgba(0,0,0,0.15), 0 0 40px rgba(255,255,255,0.08)",
        }}
      >
        {time}
      </p>

      {/* 用户 ID */}
      {user && (
        <p
          className="mt-1.5 text-[11px] font-[200] tracking-[0.2em]"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.2) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          {user.id}
        </p>
      )}
    </div>
  );
}
