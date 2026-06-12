/**
 * ProfileView —— 用户画像玻璃覆盖层
 *
 * Hero 页上滑触发，展示头像 / 用户名 / 账号 / ID / 统计。
 * 支持上传自定义头像。
 * GSAP 入场/退场动画。
 */

"use client";

import { useState, useRef, useEffect, type ChangeEvent } from "react";
import { gsap } from "@/lib/gsap";
import { useAuth } from "@/components/auth/AuthProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { fetchUserProfile, uploadAvatar, updateAvatarUrl } from "@/lib/user";
import type { UserProfile } from "@/types/config";
import { X, Camera, MessageCircle, Heart, Image as ImageIcon } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";
import { avatarColor } from "@/lib/sanitize";

interface ProfileViewProps {
  onClose: () => void;
}

export function ProfileView({ onClose }: ProfileViewProps) {
  const { user, isLoggedIn } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 初始化 avatarUrl
  useEffect(() => {
    if (user) {
      setAvatarUrl(user.avatar_url);
    }
  }, [user]);

  // 获取用户画像数据
  useEffect(() => {
    if (!isLoggedIn || !user) return;
    setLoading(true);
    fetchUserProfile().then((p) => {
      setProfile(p);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [isLoggedIn, user]);

  // 入场动画
  useEffect(() => {
    if (prefersReduced) return;
    if (!overlayRef.current || !panelRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 30, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, delay: 0.1, ease: "power3.out" }
      );
    });
    return () => ctx.revert();
  }, [prefersReduced]);

  // 关闭动画
  const handleClose = () => {
    if (!overlayRef.current || prefersReduced) return onClose();
    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: onClose,
    });
  };

  // 上传头像
  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(file);
      if (url) {
        const ok = await updateAvatarUrl(url);
        if (ok) setAvatarUrl(url);
      }
    } finally {
      setUploading(false);
    }
  };

  const username = profile?.username ?? user?.email?.split("@")[0] ?? "成员";
  const joinDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })
    : "—";

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[120] flex items-center justify-center"
      style={{
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(16px) saturate(180%)",
        WebkitBackdropFilter: "blur(16px) saturate(180%)",
        opacity: prefersReduced ? 1 : 0,
      }}
    >
      {/* 玻璃面板 */}
      <div
        ref={panelRef}
        className="w-[370px] md:w-[420px] px-8 py-10 rounded-[28px] relative"
        style={{
          opacity: prefersReduced ? 1 : 0,
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)",
          backdropFilter: "blur(24px) saturate(200%)",
          WebkitBackdropFilter: "blur(24px) saturate(200%)",
          boxShadow:
            "0 24px 80px rgba(0,0,0,0.5), 0 2px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 flex items-center justify-center w-7 h-7 rounded-full opacity-40 hover:opacity-80 transition-all duration-300"
          style={btnBaseStyle}
        >
          <X size={14} />
        </button>

        {loading ? (
          <div className="flex flex-col items-center gap-4 py-8 animate-pulse">
            <div className="w-20 h-20 rounded-full bg-white/5" />
            <div className="w-24 h-3 bg-white/5 rounded" />
            <div className="w-32 h-2 bg-white/3 rounded" />
          </div>
        ) : (
          <>
            {/* 头像区 */}
            <div className="flex flex-col items-center mb-6">
              <div className="relative">
                {/* 头像 */}
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-[200] overflow-hidden"
                  style={{
                    backgroundColor: avatarColor(username),
                    color: "rgba(255,255,255,0.5)",
                  }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    username.charAt(0).toUpperCase()
                  )}
                </div>

                {/* 上传头像按钮 */}
                <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer
                                  hover:scale-110 transition-transform"
                  style={{
                    ...btnBaseStyle,
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                  }}
                >
                  <Camera size={11} style={{ color: "rgba(255,255,255,0.5)" }} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>

              {uploading && (
                <p className="text-[9px] font-[200] mt-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                  上传中…
                </p>
              )}

              {/* 用户名 */}
              <h2 className="text-xl font-[200] tracking-[0.15em] mt-4">{username}</h2>

              {/* 邮箱 */}
              <p
                className="text-[11px] font-[200] tracking-[0.1em] mt-1"
                style={{ color: "rgba(255,255,255,0.3)" }}
              >
                {profile?.email ?? user?.email ?? "—"}
              </p>

              {/* 用户 ID */}
              <p
                className="text-[9px] font-[200] tracking-[0.15em] mt-2"
                style={{ color: "rgba(255,255,255,0.15)" }}
              >
                ID: {user?.id?.slice(0, 12) ?? "—"}…
              </p>
            </div>

            {/* 分隔线 */}
            <div className="w-full h-px mb-5" style={{ background: "rgba(255,255,255,0.05)" }} />

            {/* 统计区 */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <StatItem icon={<MessageCircle size={13} />} label="回声" value={profile?.stats.echoes ?? 0} />
              <StatItem icon={<Heart size={13} />} label="收藏" value={profile?.stats.favorites ?? 0} />
              <StatItem icon={<ImageIcon size={13} />} label="上传" value={profile?.stats.uploads ?? 0} />
            </div>

            {/* 注册时间 */}
            <p
              className="text-center text-[10px] font-[200] tracking-[0.1em]"
              style={{ color: "rgba(255,255,255,0.15)" }}
            >
              加入于 {joinDate}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/** 统计项 */
function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="opacity-30" style={{ color: "rgba(255,255,255,0.5)" }}>{icon}</div>
      <span className="text-lg font-[200] tracking-[0.05em]" style={{ color: "rgba(255,255,255,0.7)" }}>
        {value}
      </span>
      <span className="text-[9px] font-[200] tracking-[0.15em]" style={{ color: "rgba(255,255,255,0.2)" }}>
        {label}
      </span>
    </div>
  );
}
