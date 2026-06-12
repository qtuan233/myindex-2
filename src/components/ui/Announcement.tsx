/**
 * Announcement —— 首次访问公告栏
 *
 * 用户首次打开网站时弹出玻璃公告面板。
 * 内容与 使用教程.md 更新日志同步（精简版）。
 * 使用 localStorage 记录访问状态。
 * 关闭后不再显示，直到公告版本号更新。
 */

"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Bell, X } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";

/** 公告版本号 —— 更新公告内容时递增，所有用户将重新看到 */
const ANNOUNCEMENT_VERSION = 4;
const STORAGE_KEY = "qttq_announcement_seen";

/** 更新日志（与 使用教程.md 同步，精简版） */
interface UpdateEntry {
  version: string;
  date: string;
  items: string[];
}

const UPDATE_LOG: UpdateEntry[] = [
  {
    version: "v0.4.0",
    date: "2026-06-10",
    items: [
      "❀ 社交互动：评论点赞 ❤️ + 嵌套回复 💬 + 删除",
      "❀ 图片收藏：详情页收藏按钮，登录用户一键收藏",
      "❀ 用户画像：Hero 首页上滑 → 玻璃面板（头像/ID/统计）",
      "❀ 头像系统：上传自定义头像，评论区同步显示",
      "❀ 评论署名：优先显示注册用户名，非邮箱前缀",
      "❀ 上传图片自动加入场景轮播（无感刷新）",
      "❀ 修复时间偏差 8 小时（UTC → 本地）",
      "❀ 修复远程图片加载崩溃、RLS 策略缺失等底层问题",
    ],
  },
  {
    version: "v0.3.3",
    date: "2026-06-10",
    items: [
      "删除尾页 → 场景无限循环（6→1 永无止境）",
      "图片详情页新增评论框「十四行诗」",
      "登录后左上角「上传」按钮 + 玻璃上传面板",
      "登录/注册面板「砖块伸缩」动画 + 字段错峰淡入",
    ],
  },
  {
    version: "v0.3.2",
    date: "2026-06-10",
    items: [
      "注册新增用户名填写（2-30 位中英文数字下划线）",
      "注册新增人机验证（简单算术题）",
      "首次访问公告栏（本面板）",
      "修复方向键在输入框中触发场景切换",
      "修复放弃注册后页面冻结",
    ],
  },
  {
    version: "v0.3.1",
    date: "2026-06-10",
    items: [
      "注册成功 → 确认邮件弹窗 + 5 分钟倒计时",
      "超时 / 放弃 / 关面板 → 自动清理注册",
      "输入安全加固：maxLength 限制 + sanitize 清洗",
      "文件上传白名单（JPEG/PNG/WebP/GIF/AVIF）",
    ],
  },
  {
    version: "v0.3.0",
    date: "2026-06-09",
    items: [
      "全站 UI 汉化（按钮、标签、提示 全中文）",
      "注册密码 ≥8 位 + 须含数字或符号 + 二次确认",
      "按钮质感对齐导航栏（iOS 同款玻璃配方）",
      "存档页上滑滚轮退出",
    ],
  },
  {
    version: "v0.2.0",
    date: "2026-06-09",
    items: [
      "本地 JSON 存储：认证 + 数据库 + 文件存储",
      "存档系统：每张图片可添加元数据",
      "回声系统：访客可对图片留言",
      "会员上传：玻璃表单上传至本地存储",
      "点击图片 / 下滑滚轮 → 进入存档",
    ],
  },
  {
    version: "v0.1.0",
    date: "2026-06-08",
    items: [
      "8 场景点击式导航（Hero → 6 场景 → Ending）",
      "GSAP 交叉淡入淡出 + Three.js 粒子背景",
      "全局图片随机分配器（不重复）",
      "iOS 风格玻璃导航栏 + 实体方向键",
      "键盘全通道控制（方向键 / Enter / Space）",
    ],
  },
];

export function Announcement() {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 检查是否首次访问（此版本）
  useEffect(() => {
    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      const seenVersion = seen ? parseInt(seen, 10) : 0;
      if (seenVersion < ANNOUNCEMENT_VERSION) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  // 入场动画
  useEffect(() => {
    if (!visible) return;
    if (prefersReduced) return;
    if (!overlayRef.current || !panelRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0, pointerEvents: "none" },
        { opacity: 1, pointerEvents: "auto", duration: 0.4, ease: "power2.out", delay: 0.6 }
      );
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 25, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.75, ease: "power3.out" }
      );
    });

    return () => ctx.revert();
  }, [visible, prefersReduced]);

  // 关闭
  const handleDismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, String(ANNOUNCEMENT_VERSION));
    } catch { /* 忽略 */ }

    if (!overlayRef.current || prefersReduced) {
      setVisible(false);
      return;
    }

    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.35,
      ease: "power2.in",
      onComplete: () => setVisible(false),
    });
  };

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        opacity: prefersReduced ? 1 : 0,
        // 不可见时不拦截点击（避免挡住背后的 ENTER 按钮等元素）
        pointerEvents: prefersReduced ? "auto" : "none",
      }}
    >
      {/* 玻璃面板 */}
      <div
        ref={panelRef}
        className="w-[370px] md:w-[440px] px-8 pt-8 pb-6 rounded-[28px] relative flex flex-col"
        style={{
          maxHeight: "80vh",
          opacity: prefersReduced ? 1 : 0,
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)",
          backdropFilter: "blur(24px) saturate(200%)",
          WebkitBackdropFilter: "blur(24px) saturate(200%)",
          boxShadow:
            "0 24px 80px rgba(0,0,0,0.5), 0 2px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.1)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {/* 关闭按钮（固定在面板顶部） */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 z-10 flex items-center justify-center w-7 h-7 rounded-full opacity-40 hover:opacity-80 transition-all duration-300"
          style={btnBaseStyle}
        >
          <X size={14} />
        </button>

        {/* 标题区（固定不滚动） */}
        <div className="flex items-center justify-center gap-2.5 mb-5 flex-shrink-0">
          <Bell size={16} style={{ color: "rgba(255,255,255,0.4)" }} />
          <h3
            className="text-base font-[200] tracking-[0.2em]"
            style={{ color: "rgba(255,255,255,0.8)" }}
          >
            更新日志
          </h3>
        </div>

        {/* 滚动内容区 */}
        <div
          className="flex-1 overflow-y-auto pr-1 mb-5"
          style={{
            // 自定义滚动条样式
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(255,255,255,0.1) transparent",
          }}
        >
          {UPDATE_LOG.map((entry, ei) => (
            <div key={ei} className={ei > 0 ? "mt-5" : ""}>
              {/* 版本标题行 */}
              <div className="flex items-baseline gap-2 mb-2">
                <span
                  className="text-[11px] font-[300] tracking-[0.1em]"
                  style={{ color: "rgba(255,255,255,0.65)" }}
                >
                  {entry.version}
                </span>
                <span
                  className="text-[9px] font-[200] tracking-[0.15em]"
                  style={{ color: "rgba(255,255,255,0.2)" }}
                >
                  {entry.date}
                </span>
              </div>

              {/* 条目 */}
              <ul className="space-y-1.5 pl-1">
                {entry.items.map((item, ii) => (
                  <li
                    key={ii}
                    className="flex items-start gap-2 text-[11px] font-[200] tracking-[0.08em] leading-relaxed"
                    style={{ color: "rgba(255,255,255,0.45)" }}
                  >
                    <span
                      className="block mt-[5px] w-1 h-1 rounded-full flex-shrink-0"
                      style={{ background: "rgba(255,255,255,0.2)" }}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* 确认按钮（固定不滚动） */}
        <div className="flex justify-center flex-shrink-0">
          <button
            onClick={handleDismiss}
            className="px-8 py-2.5 rounded-full text-base font-[200] tracking-[0.2em]
                       hover:bg-white/10 transition-all duration-300"
            style={{
              ...btnBaseStyle,
              color: "rgba(255,255,255,0.85)",
            }}
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
