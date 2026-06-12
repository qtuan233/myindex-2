/**
 * ArchiveView —— 存档详情覆盖层
 *
 * 进入动画：背景 zoom in → UI fade out → 面板 fade in
 * 退出动画：反向
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import type { ArchiveItem, Echo } from "@/types/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuth } from "@/components/auth/AuthProvider";
import { EchoList } from "./EchoList";
import { EchoForm } from "./EchoForm";
import { X, Download, Heart, Trash2 } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";

interface ArchiveViewProps {
  imageSrc: string;
  onClose: () => void;
  onLogin?: () => void;
}

export function ArchiveView({ imageSrc, onClose, onLogin }: ArchiveViewProps) {
  const [archive, setArchive] = useState<ArchiveItem | null>(null);
  const [echoes, setEchoes] = useState<Echo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { isLoggedIn, user } = useAuth();

  // 根据图片路径查找存档记录 + 回声（含点赞/回复）+ 收藏状态
  const fetchArchive = useCallback(async () => {
    setLoading(true);

    try {
      // 并行：图片元数据 + 回声列表 + 收藏状态
      const imgFilter = `storage_path=${encodeURIComponent(imageSrc)}`;
      const [imgRes, echoesRes, favRes] = await Promise.all([
        fetch(`/api/images?${imgFilter}`),
        fetch(`/api/echoes?${imgFilter}`),
        user
          ? fetch("/api/favorites")
          : Promise.resolve({ json: () => Promise.resolve([]) } as Response),
      ]);

      // 解析图片元数据
      const imgData = (await imgRes.json()) as ArchiveItem[];
      const archiveItem = imgData.length > 0 ? imgData[0] : null;
      setArchive(archiveItem);

      // 解析回声
      const echoesData = (await echoesRes.json()) as Echo[];
      setEchoes(echoesData);

      // 解析收藏状态
      if (user) {
        const favs = (await (favRes as Response).json()) as Array<{
          storage_path: string;
        }>;
        setIsFavorited(favs.some((f) => f.storage_path === imageSrc));
      } else {
        setIsFavorited(false);
      }
    } catch (err) {
      console.error("[ArchiveView] 数据加载失败:", err);
    } finally {
      setLoading(false);
    }
  }, [imageSrc, user]);

  // 入场动画
  useEffect(() => {
    fetchArchive();

    if (prefersReduced) return;
    if (!overlayRef.current || !contentRef.current) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // 覆盖层淡入
      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: "power2.out" }
      )

      // 内容滑入
      .fromTo(
        contentRef.current,
        { opacity: 0, y: 40, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power3.out" },
        "-=0.15"
      );
    });

    return () => ctx.revert();
  }, [prefersReduced, fetchArchive]);

  // 关闭动画
  const handleClose = useCallback(() => {
    if (!overlayRef.current || prefersReduced) return onClose();

    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: onClose,
    });
  }, [prefersReduced, onClose]);

  // 上滑关闭
  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.deltaY < -30) {
        e.preventDefault();
        handleClose();
      }
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [handleClose]);

  // Esc 关闭
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [handleClose]);

  const handleEchoRefresh = () => {
    fetchArchive();
  };

  // 收藏切换
  const handleFavorite = async () => {
    if (!isLoggedIn) { onLogin?.(); return; }
    if (togglingFav) return;
    setTogglingFav(true);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storage_path: imageSrc }),
      });
      const data = (await res.json()) as { favorited: boolean };
      setIsFavorited(data.favorited);
    } catch (err) {
      console.error("[ArchiveView] 收藏操作失败:", err);
    } finally {
      setTogglingFav(false);
    }
  };

  // 删除图片（仅上传者或管理员）
  const canDelete =
    isLoggedIn &&
    archive?.uploaded_by &&
    (archive.uploaded_by === user?.id || user?.id === "local-admin-001");

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/images?storage_path=${encodeURIComponent(imageSrc)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "删除失败");
      }
      // 删除成功 → 关闭存档
      onClose();
    } catch (err) {
      console.error("[ArchiveView] 删除失败:", err);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex flex-col overflow-y-auto"
      style={{
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        opacity: prefersReduced ? 1 : 0,
      }}
    >
      {/* 关闭按钮 */}
      <button
        onClick={handleClose}
        className="fixed top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center
                   opacity-50 hover:opacity-100 transition-all duration-300"
        style={btnBaseStyle}
      >
        <X size={16} />
      </button>

      <div
        ref={contentRef}
        className="flex flex-col items-center w-full max-w-3xl mx-auto px-6 pt-16 pb-24"
        style={{ opacity: prefersReduced ? 1 : 0 }}
      >
        {/* 图片 */}
        <div className="w-full aspect-[4/3] relative rounded-2xl overflow-hidden mb-10"
          style={{
            boxShadow: "0 20px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)",
          }}
        >
          {/* 用户上传的图片用原生 img（Next.js Image 优化器无法处理运行时新增文件） */}
          {imageSrc.startsWith("/uploads/") ? (
            <img
              src={imageSrc}
              alt={archive?.title ?? "Archive Image"}
              className="w-full h-full object-cover"
            />
          ) : (
            <Image
              src={imageSrc}
              alt={archive?.title ?? "Archive Image"}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 768px"
              quality={90}
              priority
            />
          )}
        </div>

        {/* 下载 + 收藏（仅会员） */}
        {isLoggedIn && (
          <div className="w-full flex justify-end items-center gap-2 mb-2">
            {/* 收藏按钮 */}
            <button
              onClick={handleFavorite}
              disabled={togglingFav}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-[200] tracking-[0.15em]
                         opacity-45 hover:opacity-80 transition-all disabled:opacity-20"
              style={{ ...btnBaseStyle, color: isFavorited ? "rgba(255,150,150,0.7)" : "rgba(255,255,255,0.5)" }}
            >
              <Heart
                size={12}
                fill={isFavorited ? "rgba(255,150,150,0.5)" : "none"}
                strokeWidth={1.5}
              />
              {isFavorited ? "已收藏" : "收藏"}
            </button>

            {/* 下载 */}
            <a
              href={imageSrc}
              download
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-[200] tracking-[0.15em]
                         opacity-45 hover:opacity-80 transition-all"
              style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.5)" }}
            >
              <Download size={12} />
              下载原图
            </a>

            {/* 删除（仅上传者或管理员可见） */}
            {canDelete && (
              <div className="flex items-center gap-1.5">
                {confirmDelete ? (
                  <>
                    <button
                      onClick={handleDelete}
                      disabled={deleting}
                      className="flex items-center gap-1 px-3 py-2 rounded-full text-[11px] font-[200] tracking-[0.1em]
                                 opacity-70 hover:opacity-100 transition-all disabled:opacity-30"
                      style={{
                        ...btnBaseStyle,
                        color: "rgba(255,100,100,0.8)",
                      }}
                    >
                      {deleting ? "删除中…" : "确认删除"}
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                      className="px-3 py-2 rounded-full text-[11px] font-[200] tracking-[0.1em]
                                 opacity-40 hover:opacity-70 transition-all disabled:opacity-20"
                      style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.4)" }}
                    >
                      取消
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-[200] tracking-[0.15em]
                               opacity-45 hover:opacity-80 transition-all"
                    style={{ ...btnBaseStyle, color: "rgba(255,150,150,0.6)" }}
                  >
                    <Trash2 size={12} />
                    删除
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 元数据区 */}
        <div className="w-full space-y-8">
          {/* Archive ID */}
          {archive ? (
            <div className="space-y-6">
              <p
                className="text-[11px] font-[200] tracking-[0.3em]"
                style={{ color: "rgba(255,255,255,0.25)" }}
              >
                存档 #{String(archive.id).padStart(3, "0")}
              </p>

              <h2 className="text-2xl md:text-3xl font-[200] tracking-[0.15em]">
                {archive.title}
              </h2>

              <div
                className="grid grid-cols-2 gap-4 text-xs font-[200] tracking-[0.1em]"
                style={{ color: "rgba(255,255,255,0.35)" }}
              >
                <div>
                  <span style={{ color: "rgba(255,255,255,0.2)" }}>作者</span>
                  <p className="mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                    {archive.author}
                  </p>
                </div>
                {archive.date && (
                  <div>
                    <span style={{ color: "rgba(255,255,255,0.2)" }}>日期</span>
                    <p className="mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                      {archive.date}
                    </p>
                  </div>
                )}
                {archive.source && (
                  <div>
                    <span style={{ color: "rgba(255,255,255,0.2)" }}>来源</span>
                    <p className="mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                      {archive.source}
                    </p>
                  </div>
                )}
                {archive.location && (
                  <div>
                    <span style={{ color: "rgba(255,255,255,0.2)" }}>地点</span>
                    <p className="mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                      {archive.location}
                    </p>
                  </div>
                )}
              </div>

              {archive.description && (
                <p
                  className="text-sm font-[200] tracking-[0.1em] leading-relaxed"
                  style={{ color: "rgba(255,255,255,0.45)" }}
                >
                  {archive.description}
                </p>
              )}

              {archive.quote && (
                <p
                  className="text-base font-[200] tracking-[0.15em] italic"
                  style={{ color: "rgba(255,255,255,0.35)" }}
                >
                  「{archive.quote}」
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p
                className="text-sm font-[200] tracking-[0.1em]"
                style={{ color: "rgba(255,255,255,0.25)" }}
              >
                {isLoggedIn
                  ? "暂无补充信息，留下回声记录此图。"
                  : (
                    <>暂无补充信息。
                      {onLogin && (
                        <button
                          onClick={onLogin}
                          className="underline underline-offset-2 hover:opacity-80 transition-opacity ml-1"
                          style={{ color: "rgba(255,255,255,0.4)" }}
                        >
                          登录
                        </button>
                      )}
                      后可留下回声。
                    </>
                  )}
              </p>
            </div>
          )}
        </div>

        {/* 分隔线 */}
        <div
          className="w-full h-px my-10"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />

        {/* 回声区 */}
        <div className="w-full space-y-6">
          <p
            className="text-[10px] font-[200] tracking-[0.3em]"
            style={{ color: "rgba(255,255,255,0.2)" }}
          >
            回声
          </p>

          <EchoList
            echoes={echoes}
            loading={loading}
            imageId={archive?.id}
            storagePath={imageSrc}
            imageUploadedBy={archive?.uploaded_by ?? null}
            onRefresh={handleEchoRefresh}
            onLogin={onLogin}
          />

          {archive ? (
            <EchoForm imageId={archive.id} storagePath={imageSrc} placeholder="十四行诗" onSubmitted={handleEchoRefresh} onLogin={onLogin} />
          ) : (
            <EchoForm storagePath={imageSrc} placeholder="十四行诗" onSubmitted={handleEchoRefresh} onLogin={onLogin} />
          )}
        </div>
      </div>

    </div>
  );
}
