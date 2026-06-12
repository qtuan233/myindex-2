/**
 * EchoList —— 回声列表（含点赞、回复、头像）
 *
 * 会员可点赞 / 回复回声，游客只能阅读。
 * 回复以嵌套形式展示，支持展开/收起。
 */

"use client";

import { useState, type FormEvent } from "react";
import type { Echo } from "@/types/config";
import { useAuth } from "@/components/auth/AuthProvider";
import { Heart, MessageCircle, ChevronDown, ChevronUp, Send, Trash2 } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";
import { sanitize, avatarColor } from "@/lib/sanitize";

interface EchoListProps {
  echoes: Echo[];
  loading: boolean;
  /** 图片关联信息（用于回复提交） */
  imageId?: number;
  storagePath?: string;
  /** 图片上传者 ID（用于判断删除权限） */
  imageUploadedBy?: string | null;
  /** 操作后刷新 */
  onRefresh: () => void;
  /** 未登录时触发 */
  onLogin?: () => void;
}

const MAX_CONTENT_LEN = 500;

export function EchoList({ echoes, loading, imageId, storagePath, imageUploadedBy, onRefresh, onLogin }: EchoListProps) {
  const { user, isLoggedIn } = useAuth();
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replying, setReplying] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Set<number>>(new Set());
  const [togglingLike, setTogglingLike] = useState<Set<number>>(new Set());
  const [deletingId, setDeletingId] = useState<number | null>(null); // 正在删除的 echo id

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-8 bg-white/3 rounded" />
        ))}
      </div>
    );
  }

  if (echoes.length === 0) {
    return (
      <p
        className="text-xs font-[200] tracking-[0.15em] py-6 text-center"
        style={{ color: "rgba(255,255,255,0.15)" }}
      >
        尚未有人留下回声
      </p>
    );
  }

  /* ---- 点赞切换 ---- */
  const handleLike = async (echo: Echo) => {
    if (!isLoggedIn) { onLogin?.(); return; }
    if (togglingLike.has(echo.id)) return;

    setTogglingLike((prev) => new Set(prev).add(echo.id));
    try {
      await fetch(`/api/echoes/${echo.id}/like`, { method: "POST" });
      onRefresh();
    } catch (err) {
      console.error("[EchoList] 点赞操作失败:", err);
    } finally {
      setTogglingLike((prev) => { const s = new Set(prev); s.delete(echo.id); return s; });
    }
  };

  /* ---- 删除回声 ---- */
  const handleDelete = async (echo: Echo) => {
    if (!isLoggedIn || deletingId) return;
    // 权限：作者 或 图片上传者
    const canDelete = echo.user_id === user?.id || (imageUploadedBy && imageUploadedBy === user?.id);
    if (!canDelete) return;

    setDeletingId(echo.id);
    try {
      const res = await fetch(`/api/echoes/${echo.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "删除失败");
      }
      onRefresh();
      setDeletingId(null);
    } catch (err) {
      console.error("[EchoList] 删除失败:", err);
      setDeletingId(null);
    }
  };

  /* ---- 回复提交 ---- */
  const handleReplySubmit = async (e: FormEvent, parentEcho: Echo) => {
    e.preventDefault();
    if (replying || !isLoggedIn) return;
    const clean = sanitize(replyContent, MAX_CONTENT_LEN);
    if (!clean) return;

    setReplying(true);
    try {
      const res = await fetch("/api/echoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_id: imageId ?? parentEcho.image_id ?? null,
          storage_path: storagePath ?? parentEcho.storage_path ?? null,
          content: clean,
          parent_id: parentEcho.id,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "回复失败");
      }
      setReplyContent("");
      setReplyTo(null);
      // 确保父回声的回复区展开
      setExpandedReplies((prev) => new Set(prev).add(parentEcho.id));
      onRefresh();
    } catch (err) {
      console.error("[EchoList] 回复失败:", err);
    } finally {
      setReplying(false);
    }
  };

  /* ---- 格式化时间 ---- */
  const formatTime = (ts: string) => {
    try {
      // timestamp 可能无时区标记，补 'Z' 确保 UTC 解析
      const d = new Date(ts.endsWith("Z") || ts.includes("+") ? ts : ts + "Z");
      const now = new Date();
      const diff = now.getTime() - d.getTime();
      if (diff < 60_000) return "刚刚";
      if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
      if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
      return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <div className="space-y-5">
      {echoes.map((echo) => {
        const hasReplies = (echo.replies?.length ?? 0) > 0;
        const isExpanded = expandedReplies.has(echo.id);
        const likeCount = echo.like_count ?? 0;

        // 显示名：自己的回声优先用当前用户名，掩盖旧数据的邮箱值
        const isOwn = !!(user && echo.user_id === user.id);
        const currentUsername = user?.username || user?.email?.split("@")[0] || echo.visitor_name;
        const displayName = isOwn ? currentUsername : echo.visitor_name;
        const currentAvatarUrl = user?.avatar_url || null;

        return (
          <div key={echo.id}>
            {/* ---- 回声卡片 ---- */}
            <div className="group">
              {/* 头像 + 用户名 + 时间 + 删除 */}
              <div className="flex items-center gap-2.5 mb-2">
                {/* 头像：自己的用真实头像，否则用彩色字母 */}
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-[300] flex-shrink-0 overflow-hidden"
                  style={{
                    backgroundColor: isOwn && currentAvatarUrl
                      ? "transparent"
                      : avatarColor(displayName),
                    color: "rgba(255,255,255,0.6)",
                  }}
                >
                  {isOwn && currentAvatarUrl ? (
                    <img
                      src={currentAvatarUrl}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>

                <span
                  className="text-[11px] font-[200] tracking-[0.1em]"
                  style={{ color: "rgba(255,255,255,0.3)" }}
                >
                  {displayName}
                </span>

                <span
                  className="text-[9px] font-[200] tracking-[0.1em]"
                  style={{ color: "rgba(255,255,255,0.15)" }}
                >
                  {formatTime(echo.created_at)}
                </span>

                {/* 删除（作者或图片上传者可见） */}
                {isLoggedIn && (echo.user_id === user?.id || (imageUploadedBy && imageUploadedBy === user?.id)) && (
                  <button
                    onClick={() => handleDelete(echo)}
                    disabled={deletingId === echo.id}
                    className="ml-auto opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-all
                               disabled:opacity-20 p-0.5 rounded-full"
                    style={btnBaseStyle}
                    title="删除"
                  >
                    <Trash2 size={11} style={{ color: "rgba(255,150,150,0.7)" }} />
                  </button>
                )}
              </div>

              {/* 内容 */}
              <p
                className="text-base font-[200] tracking-[0.08em] leading-relaxed mb-2.5 pl-8"
                style={{ color: "rgba(255,255,255,0.55)" }}
              >
                {echo.content}
              </p>

              {/* 操作栏 */}
              <div className="flex items-center gap-4 pl-8">
                {/* 点赞 */}
                <button
                  onClick={() => handleLike(echo)}
                  disabled={togglingLike.has(echo.id)}
                  className="flex items-center gap-1 text-[11px] font-[200] tracking-[0.1em]
                             opacity-35 hover:opacity-75 transition-all disabled:opacity-20"
                  style={{
                    ...btnBaseStyle,
                    color: echo.liked_by_user
                      ? "rgba(255,150,150,0.8)"
                      : "rgba(255,255,255,0.5)",
                  }}
                >
                  <Heart
                    size={11}
                    fill={echo.liked_by_user ? "rgba(255,150,150,0.6)" : "none"}
                    strokeWidth={1.5}
                  />
                  {likeCount > 0 && likeCount}
                </button>

                {/* 回复 */}
                <button
                  onClick={() => {
                    if (!isLoggedIn) { onLogin?.(); return; }
                    setReplyTo(replyTo === echo.id ? null : echo.id);
                    setReplyContent("");
                  }}
                  className="flex items-center gap-1 text-[11px] font-[200] tracking-[0.1em]
                             opacity-35 hover:opacity-75 transition-all"
                  style={{
                    ...btnBaseStyle,
                    color: replyTo === echo.id
                      ? "rgba(255,255,255,0.6)"
                      : "rgba(255,255,255,0.4)",
                  }}
                >
                  <MessageCircle size={11} strokeWidth={1.5} />
                  回复
                </button>

                {/* 展开/收起回复 */}
                {hasReplies && (
                  <button
                    onClick={() => {
                      setExpandedReplies((prev) => {
                        const s = new Set(prev);
                        if (s.has(echo.id)) s.delete(echo.id);
                        else s.add(echo.id);
                        return s;
                      });
                    }}
                    className="flex items-center gap-1 text-[11px] font-[200] tracking-[0.1em]
                               opacity-30 hover:opacity-65 transition-all"
                    style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.35)" }}
                  >
                    {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                    {echo.replies!.length} 条回复
                  </button>
                )}
              </div>

              {/* 回复输入框 */}
              {replyTo === echo.id && isLoggedIn && (
                <form
                  onSubmit={(e) => handleReplySubmit(e, echo)}
                  className="mt-3 pl-8 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    maxLength={MAX_CONTENT_LEN}
                    placeholder={`回复 ${echo.visitor_name}…`}
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2
                               text-xs font-[200] tracking-[0.1em] outline-none
                               focus:border-white/20 transition-all"
                    style={{ color: "rgba(255,255,255,0.6)" }}
                    required
                  />
                  <button
                    type="submit"
                    disabled={replying || !replyContent.trim()}
                    className="p-2 rounded-lg disabled:opacity-20 hover:opacity-80 transition-all"
                    style={btnBaseStyle}
                  >
                    <Send size={12} className="opacity-50" />
                  </button>
                </form>
              )}
            </div>

            {/* ---- 嵌套回复 ---- */}
            {hasReplies && isExpanded && (
              <div className="mt-2 ml-8 pl-4 space-y-4"
                style={{ borderLeft: "1px solid rgba(255,255,255,0.06)" }}>
                {echo.replies!.map((reply) => {
                  const replyIsOwn = !!(user && reply.user_id === user.id);
                  const replyDisplayName = replyIsOwn ? currentUsername : reply.visitor_name;
                  const replyCanDelete = reply.user_id === user?.id || (imageUploadedBy && imageUploadedBy === user?.id);
                  return (
                  <div key={reply.id} className="group/reply">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      {/* 头像 */}
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-[300] flex-shrink-0 overflow-hidden"
                        style={{
                          backgroundColor: replyIsOwn && currentAvatarUrl
                            ? "transparent"
                            : avatarColor(replyDisplayName),
                          color: "rgba(255,255,255,0.6)",
                        }}
                      >
                        {replyIsOwn && currentAvatarUrl ? (
                          <img
                            src={currentAvatarUrl}
                            alt={replyDisplayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          replyDisplayName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <span
                        className="text-[10px] font-[200] tracking-[0.1em]"
                        style={{ color: "rgba(255,255,255,0.25)" }}
                      >
                        {replyDisplayName}
                      </span>
                      <span
                        className="text-[8px] font-[200] tracking-[0.1em]"
                        style={{ color: "rgba(255,255,255,0.12)" }}
                      >
                        {formatTime(reply.created_at)}
                      </span>
                      {/* 删除（作者或图片上传者可见） */}
                      {isLoggedIn && replyCanDelete && (
                        <button
                          onClick={() => handleDelete(reply)}
                          disabled={deletingId === reply.id}
                          className="ml-auto opacity-0 group-hover/reply:opacity-40 hover:!opacity-80 transition-all
                                     disabled:opacity-20 p-0.5 rounded-full"
                          style={btnBaseStyle}
                          title="删除"
                        >
                          <Trash2 size={10} style={{ color: "rgba(255,150,150,0.7)" }} />
                        </button>
                      )}
                    </div>
                    <p
                      className="text-xs font-[200] tracking-[0.08em] leading-relaxed pl-7"
                      style={{ color: "rgba(255,255,255,0.4)" }}
                    >
                      {reply.content}
                    </p>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
