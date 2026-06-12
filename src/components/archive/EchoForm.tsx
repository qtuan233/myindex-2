/**
 * EchoForm —— 留下回声（会员专属）
 *
 * 访客只能阅读回声，会员才可创建回声。
 * 支持通过 imageId 或 storagePath 关联图片。
 * 不触碰 images 表，绕过 RLS 问题。
 */

"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { btnBaseStyle } from "@/lib/glassStyle";
import { sanitize } from "@/lib/sanitize";

interface EchoFormProps {
  imageId?: number;
  storagePath?: string;
  placeholder?: string;
  onSubmitted: () => void;
  onLogin?: () => void;
}

const MAX_NAME_LEN = 60;
const MAX_CONTENT_LEN = 500;

export function EchoForm({ imageId, storagePath, placeholder, onSubmitted, onLogin }: EchoFormProps) {
  const { user, isLoggedIn } = useAuth();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // 访客：显示登录引导
  if (!isLoggedIn) {
    return (
      <div className="text-center py-3">
        <p
          className="text-xs font-[200] tracking-[0.1em] mb-3"
          style={{ color: "rgba(255,255,255,0.25)" }}
        >
          登录后即可留言
        </p>
        {onLogin && (
          <button
            onClick={onLogin}
            className="px-6 py-2 rounded-full text-sm font-[200] tracking-[0.15em]
                       hover:opacity-80 transition-all"
            style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.5)" }}
          >
            登录
          </button>
        )}
      </div>
    );
  }

  // 会员：留言表单
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanContent = sanitize(content, MAX_CONTENT_LEN);
    if (!cleanContent) return;

    if (!imageId && !storagePath) {
      setError("无法确定关联图片");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/echoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_id: imageId ?? null,
          storage_path: storagePath ?? null,
          content: cleanContent,
          parent_id: null, // 顶层回声
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "发送失败");
      }

      setContent("");
      onSubmitted();
    } catch (err: unknown) {
      console.error("[EchoForm] 提交异常:", err);
      const msg = (err as { message?: string })?.message || "发送失败";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_CONTENT_LEN}
          placeholder={placeholder ?? "留下回声..."}
          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2
                     text-xs font-[200] tracking-[0.1em] outline-none
                     focus:border-white/20 transition-all duration-300"
          style={{ color: "rgba(255,255,255,0.6)" }}
          required
        />
        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="p-2 rounded-lg disabled:opacity-20 hover:opacity-80 transition-all"
          style={btnBaseStyle}
        >
          <Send size={14} className="opacity-50" />
        </button>
      </div>

      {error && (
        <p
          className="text-[10px] font-[200] text-center"
          style={{ color: "rgba(255,100,100,0.6)" }}
        >
          {error}
        </p>
      )}
    </form>
  );
}
