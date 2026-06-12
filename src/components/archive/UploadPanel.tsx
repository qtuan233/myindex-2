/**
 * UploadPanel —— 会员上传面板
 *
 * 沉浸式玻璃表单，避免 dashboard 风格。
 * 上传图片到本地存储，元数据写入本地 JSON。
 */

"use client";

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from "react";
import { gsap } from "@/lib/gsap";
import type { ArchiveItem } from "@/types/config";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuth } from "@/components/auth/AuthProvider";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";
import { sanitize } from "@/lib/sanitize";

/* ---- 输入长度限制 ---- */
const MAX_TITLE_LEN = 120;
const MAX_SOURCE_LEN = 120;
const MAX_DESC_LEN = 1000;
const MAX_LOCATION_LEN = 80;
const MAX_MOOD_LEN = 80;
const MAX_QUOTE_LEN = 300;

interface UploadPanelProps {
  imageSrc?: string; // 如果从存档页进入，预填图片路径
  onClose: () => void;
  onCreated: (item: ArchiveItem) => void;
}

export function UploadPanel({ imageSrc, onClose, onCreated }: UploadPanelProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [mood, setMood] = useState("");
  const [quote, setQuote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>(imageSrc ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 入场动画
  useEffect(() => {
    if (prefersReduced) return;
    if (!overlayRef.current || !panelRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 30, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.5, delay: 0.1, ease: "power3.out" }
      );
    });
    return () => ctx.revert();
  }, [prefersReduced]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!imageSrc && !file) {
      setError("请选择图片");
      return;
    }
    const cleanTitle = sanitize(title, MAX_TITLE_LEN);
    const cleanDesc = sanitize(description, MAX_DESC_LEN);
    if (!cleanTitle || !cleanDesc) {
      setError("请填写标题和描述");
      return;
    }
    const cleanSource = sanitize(source, MAX_SOURCE_LEN) || null;

    // 文件大小限制（50MB）
    if (file && file.size > 50 * 1024 * 1024) {
      setError("文件大小不能超过 50MB");
      return;
    }
    // 文件类型白名单
    if (file && !["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(file.type)) {
      setError("仅支持 JPEG / PNG / WebP / GIF / AVIF 格式");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      let storagePath = imageSrc ?? "";

      // 阶段 1：上传文件到本地
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) {
          const errData = await uploadRes.json();
          throw new Error(errData.error || "上传失败");
        }
        const uploadData = (await uploadRes.json()) as { storage_path: string };
        storagePath = uploadData.storage_path;
      }

      // 阶段 2：写入元数据
      const res = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storage_path: storagePath,
          title: cleanTitle,
          source: cleanSource,
          description: cleanDesc,
          date: date || null,
          location: sanitize(location || "", MAX_LOCATION_LEN) || null,
          mood: sanitize(mood || "", MAX_MOOD_LEN) || null,
          quote: sanitize(quote || "", MAX_QUOTE_LEN) || null,
          author: "QTTQ",
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "写入元数据失败");
      }

      const data = (await res.json()) as ArchiveItem;
      onCreated(data);
    } catch (err: unknown) {
      console.error("[UploadPanel] 上传异常:", err);
      const msg = (err as { message?: string })?.message || "上传失败";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        opacity: prefersReduced ? 1 : 0,
      }}
    >
      <div
        ref={panelRef}
        className="glass w-full max-w-lg max-h-[85vh] overflow-y-auto px-6 py-8 rounded-3xl relative"
        style={{ opacity: prefersReduced ? 1 : 0 }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 flex items-center justify-center w-7 h-7 rounded-full opacity-40 hover:opacity-80 transition-all duration-300"
          style={btnBaseStyle}
        >
          <X size={14} />
        </button>

        <h2
          className="text-center text-base font-[200] tracking-[0.2em] mb-8"
          style={{ color: "rgba(255,255,255,0.7)" }}
        >
          新建存档条目
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 图片 */}
          <div>
            <label className="block text-[10px] font-[200] tracking-[0.2em] mb-1.5"
              style={{ color: "rgba(255,255,255,0.3)" }}>图片 *</label>
            {preview ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden mb-2"
                style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                <img src={preview} alt="预览" className="w-full h-full object-cover" />
              </div>
            ) : null}
            <label className="flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer
                            hover:opacity-80 transition-all text-sm font-[200] tracking-[0.1em]"
              style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.4)" }}>
              <ImageIcon size={14} />
              {file ? file.name : "选择图片…"}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          {/* 必填字段 */}
          <InputRow label="标题 *" value={title} onChange={setTitle} maxLen={MAX_TITLE_LEN} />
          <InputRow label="来源" value={source} onChange={setSource} placeholder="原始摄影" maxLen={MAX_SOURCE_LEN} />
          <div>
            <label className="block text-[10px] font-[200] tracking-[0.2em] mb-1.5"
              style={{ color: "rgba(255,255,255,0.3)" }}>描述 *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={MAX_DESC_LEN}
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                         text-xs font-[200] tracking-[0.1em] outline-none resize-none
                         focus:border-white/20 transition-all"
              style={{ color: "rgba(255,255,255,0.7)" }}
            />
          </div>

          {/* 可选字段 */}
          <div className="grid grid-cols-2 gap-3">
            <InputRow label="日期" value={date} onChange={setDate} placeholder="2026-06-09" maxLen={10} />
            <InputRow label="地点" value={location} onChange={setLocation} maxLen={MAX_LOCATION_LEN} />
          </div>
          <InputRow label="氛围" value={mood} onChange={setMood} placeholder="安静 / 雨 / 黄昏…" maxLen={MAX_MOOD_LEN} />
          <InputRow label="引用" value={quote} onChange={setQuote} placeholder="一段引用文字…" maxLen={MAX_QUOTE_LEN} />

          {error && (
            <p className="text-[10px] font-[200] text-center"
              style={{ color: "rgba(255,100,100,0.6)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full text-base font-[200] tracking-[0.2em]
                       hover:bg-white/10 transition-all disabled:opacity-30 flex items-center justify-center gap-2"
            style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.8)" }}
          >
            <Upload size={16} />
            {submitting ? "存档中…" : "提交至存档"}
          </button>
        </form>
      </div>
    </div>
  );
}

/** 单行输入 */
function InputRow({
  label, value, onChange, placeholder, maxLen,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; maxLen?: number;
}) {
  return (
    <div>
      <label className="block text-[10px] font-[200] tracking-[0.2em] mb-1.5"
        style={{ color: "rgba(255,255,255,0.3)" }}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLen}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                   text-xs font-[200] tracking-[0.1em] outline-none
                   focus:border-white/20 transition-all"
        style={{ color: "rgba(255,255,255,0.7)" }}
      />
    </div>
  );
}
