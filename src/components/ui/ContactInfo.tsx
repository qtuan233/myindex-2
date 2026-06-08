/**
 * ContactInfo —— 极简联系方式
 *
 * 仅显示 Email、GitHub、其他链接。
 * 低不透明度，hover 时显现。
 */

"use client";

import { SITE_CONFIG } from "@/config";
import { Mail, ExternalLink } from "lucide-react";

export function ContactInfo() {
  const { email, github, other } = SITE_CONFIG.contact;

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      {/* Email */}
      <a
        href={`mailto:${email}`}
        className="flex items-center gap-2 text-sm font-[300] tracking-[0.1em] opacity-35 hover:opacity-80 transition-opacity duration-300"
        style={{ color: "rgba(255,255,255,0.8)" }}
      >
        <Mail size={14} />
        <span>{email}</span>
      </a>

      {/* GitHub */}
      <a
        href={github}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-sm font-[300] tracking-[0.1em] opacity-35 hover:opacity-80 transition-opacity duration-300"
        style={{ color: "rgba(255,255,255,0.8)" }}
      >
        {/* GitHub 图标（内联 SVG，因 lucide-react 版本无此图标） */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
        <span>GitHub</span>
      </a>

      {/* 其他链接 */}
      {other.map((link) => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm font-[300] tracking-[0.1em] opacity-35 hover:opacity-80 transition-opacity duration-300"
          style={{ color: "rgba(255,255,255,0.8)" }}
        >
          <ExternalLink size={14} />
          <span>{link.label}</span>
        </a>
      ))}
    </div>
  );
}
