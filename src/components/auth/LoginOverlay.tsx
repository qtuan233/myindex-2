/**
 * LoginOverlay —— 玻璃登录/注册面板
 *
 * 视觉参考：存档终端 / 安全访问面板 / iOS 玻璃态
 * 背景模糊可见，覆盖层淡入动画。
 * 支持登录 / 注册双模式切换。
 *
 * 注册规则：密码 ≥8 位、须含数字或符号、二次确认一致。
 * 注册成功后：自动切回登录模式 + 预填邮箱密码 + 显示确认提示。
 */

"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { gsap } from "@/lib/gsap";
import { useAuth } from "./AuthProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { LogIn, UserPlus, X } from "lucide-react";
import { btnBaseStyle } from "@/lib/glassStyle";
import { sanitize } from "@/lib/sanitize";

interface LoginOverlayProps {
  onClose: () => void;
}

type Mode = "login" | "register";

/** 输入长度限制 */
const MAX_EMAIL_LEN = 254;
const MAX_USERNAME_LEN = 30;
const MAX_PASSWORD_LEN = 128;

/** 用户名校验：2-30 位，中文/字母/数字/下划线，不能纯数字 */
function validateUsername(name: string): string | null {
  if (name.length < 2) return "用户名至少 2 个字符";
  if (name.length > MAX_USERNAME_LEN) return "用户名不能超过 30 个字符";
  if (!/^[一-龥a-zA-Z0-9_]+$/.test(name)) return "用户名只能包含中文、字母、数字和下划线";
  if (/^\d+$/.test(name)) return "用户名不能为纯数字";
  return null;
}

/** 生成简单算术题 */
function generateCaptcha() {
  const a = Math.floor(Math.random() * 8) + 1; // 1-8
  const b = Math.floor(Math.random() * 8) + 1; // 1-8
  return { a, b, answer: a + b };
}

/** 密码强度校验 */
function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "密码长度至少 8 位";
  if (!/[0-9!@#$%^&*(),.?":{}|<>_\-+=\[\]\\;'/`~]/.test(pw)) return "密码须包含数字或符号";
  return null;
}

/** 简单邮箱格式校验 */
function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function LoginOverlay({ onClose }: LoginOverlayProps) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 注册成功后的等待确认状态
  const [username, setUsername] = useState("");
  const [captchaA, setCaptchaA] = useState(0);
  const [captchaB, setCaptchaB] = useState(0);
  const [captchaInput, setCaptchaInput] = useState("");
  const [successMsg, setSuccessMsg] = useState(""); // 注册成功后的内联提示

  // 初始化人机验证
  const refreshCaptcha = () => {
    const { a, b } = generateCaptcha();
    setCaptchaA(a);
    setCaptchaB(b);
    setCaptchaInput("");
  };

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // 入场动画 + 初始化验证码
  useEffect(() => {
    refreshCaptcha();
    if (prefersReduced) return;
    if (!overlayRef.current || !panelRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: "power2.out" }
      );
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 20, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.1, ease: "power3.out" }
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

  // 切换模式（砖块伸缩动画 + 字段淡入/淡出）
  const switchMode = (m: Mode) => {
    if (m === mode) return; // 相同模式不切换
    const panel = panelRef.current;
    if (!panel || prefersReduced) {
      setMode(m);
      setError(""); setFieldError(""); setSuccessMsg("");
      setConfirmPassword(""); setUsername("");
      if (m === "register") refreshCaptcha();
      return;
    }

    /* ================================================================
     * 收缩方向：注册 → 登录
     *   1. 锁定面板高度
     *   2. 淡出注册专属字段（opacity + y 上移）
     *   3. 150ms 后切换模式 + 面板高度收缩
     * ================================================================ */
    if (mode === "register" && m === "login") {
      const fields = panel.querySelectorAll(".register-only-field");
      const oldHeight = panel.scrollHeight;
      gsap.set(panel, { height: oldHeight, overflow: "hidden" });

      // 淡出注册专属字段
      if (fields.length > 0) {
        gsap.to(fields, {
          opacity: 0,
          y: -6,
          duration: 0.2,
          ease: "power2.in",
        });
      }

      // 稍作延迟后切换模式（字段淡出与面板收缩重叠）
      setTimeout(() => {
        flushSync(() => {
          setMode(m);
          setError(""); setFieldError(""); setSuccessMsg("");
          setConfirmPassword(""); setUsername("");
        });

        const p = panelRef.current;
        if (!p) return;

        p.style.height = "auto";
        const newHeight = p.scrollHeight;
        p.style.height = `${oldHeight}px`;
        p.offsetHeight; // 强制回流

        gsap.to(p, {
          height: newHeight,
          duration: 0.45,
          ease: "power3.inOut",
          onComplete: () => {
            p.style.height = "auto";
            p.style.overflow = "";
          },
        });
      }, 150);
      return;
    }

    /* ================================================================
     * 展开方向：登录 → 注册
     *   1. 锁定面板高度
     *   2. flushSync 渲染注册字段
     *   3. 新字段设为透明 + 上移
     *   4. 面板高度展开
     *   5. 新字段错峰淡入（stagger）
     * ================================================================ */
    const oldHeight = panel.scrollHeight;
    gsap.set(panel, { height: oldHeight, overflow: "hidden" });

    flushSync(() => {
      setMode(m);
      setError(""); setFieldError(""); setSuccessMsg("");
      setConfirmPassword(""); setUsername("");
      if (m === "register") refreshCaptcha();
    });

    const p = panelRef.current;
    if (!p) return;

    // 新渲染的注册字段 → 初始不可见
    const newFields = p.querySelectorAll(".register-only-field");
    if (newFields.length > 0) {
      gsap.set(newFields, { opacity: 0, y: -8 });
    }

    // 测量新高度 → 锁定 → 动画
    p.style.height = "auto";
    const newHeight = p.scrollHeight;
    p.style.height = `${oldHeight}px`;
    p.offsetHeight;

    gsap.to(p, {
      height: newHeight,
      duration: 0.55,
      ease: "power3.inOut",
      onComplete: () => {
        p.style.height = "auto";
        p.style.overflow = "";
      },
    });

    // 注册字段错峰淡入（面板展开 80ms 后开始）
    if (newFields.length > 0) {
      gsap.to(newFields, {
        opacity: 1,
        y: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: "power3.out",
        delay: 0.08,
      });
    }
  };

  // 实时密码校验
  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (mode === "register" && val.length > 0) {
      const err = validatePassword(val);
      setFieldError(err ?? "");
    } else {
      setFieldError("");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    // 清洗输入
    const cleanEmail = sanitize(email, MAX_EMAIL_LEN);

    // 邮箱格式校验
    if (!validateEmail(cleanEmail)) {
      setError("请输入有效的邮箱地址");
      return;
    }

    // 注册模式额外校验
    if (mode === "register") {
      // 用户名校验
      const cleanUsername = sanitize(username, MAX_USERNAME_LEN);
      if (!cleanUsername) {
        setError("请输入用户名");
        return;
      }
      const nameErr = validateUsername(cleanUsername);
      if (nameErr) {
        setError(nameErr);
        return;
      }
      // 密码校验
      const pwErr = validatePassword(password);
      if (pwErr) {
        setError(pwErr);
        return;
      }
      if (password !== confirmPassword) {
        setError("两次输入的密码不一致");
        return;
      }
      // 人机验证
      const captchaResult = parseInt(captchaInput, 10);
      if (isNaN(captchaResult) || captchaResult !== captchaA + captchaB) {
        setError("人机验证答案错误，请重新计算");
        refreshCaptcha();
        return;
      }
    }

    setSubmitting(true);
    setError("");

    // 调用登录或注册
    let result: { error?: string };
    if (mode === "register") {
      const cleanUsername = sanitize(username, MAX_USERNAME_LEN);
      result = await signup(cleanEmail, password, cleanUsername);
    } else {
      result = await login(cleanEmail, password);
    }

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
    } else {
      // 登录/注册成功 → 保持 submitting=true 防止重复点击（父组件检测 isLoggedIn 后关闭面板）
      // 安全网：若 8 秒后面板因故未关闭，恢复按钮可点击状态
      setTimeout(() => setSubmitting(false), 8000);
    }
  };

  /* ================================================================
   * 登录 / 注册表单视图
   * ================================================================ */
  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{
        background: "rgba(0,0,0,0.5)",
        backdropFilter: "blur(16px) saturate(180%)",
        WebkitBackdropFilter: "blur(16px) saturate(180%)",
        opacity: prefersReduced ? 1 : 0,
      }}
    >
      {/* 玻璃面板 —— 与导航栏同款质感 */}
      <div
        ref={panelRef}
        className="w-[340px] md:w-[400px] px-8 py-10 rounded-[28px] relative"
        style={{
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
        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 flex items-center justify-center w-7 h-7 rounded-full opacity-40 hover:opacity-80 transition-all duration-300"
          style={btnBaseStyle}
        >
          <X size={14} />
        </button>

        {/* 模式切换标签 */}
        <div className="flex justify-center gap-1 mb-8">
          <button
            onClick={() => switchMode("login")}
            className="px-5 py-1.5 rounded-full text-sm font-[200] tracking-[0.15em] transition-all duration-300"
            style={{
              color: mode === "login" ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.2)",
              background: mode === "login" ? "rgba(255,255,255,0.10)" : "transparent",
              border: mode === "login" ? "1px solid rgba(255,255,255,0.08)" : "1px solid transparent",
            }}
          >
            登录
          </button>
          <button
            onClick={() => switchMode("register")}
            className="px-5 py-1.5 rounded-full text-sm font-[200] tracking-[0.15em] transition-all duration-300"
            style={{
              color: mode === "register" ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.2)",
              background: mode === "register" ? "rgba(255,255,255,0.10)" : "transparent",
              border: mode === "register" ? "1px solid rgba(255,255,255,0.08)" : "1px solid transparent",
            }}
          >
            注册
          </button>
        </div>

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* 邮箱 */}
          <div>
            <label
              className="block text-xs font-[200] tracking-[0.15em] mb-1.5"
              style={{ color: "rgba(255,255,255,0.35)" }}
            >
              邮箱
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={MAX_EMAIL_LEN}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                         text-sm font-[200] tracking-[0.1em] outline-none
                         focus:border-white/25 focus:bg-white/8
                         transition-all duration-300"
              style={{ color: "rgba(255,255,255,0.8)" }}
              placeholder="your@email.com"
              required
            />
          </div>

          {/* 用户名（仅注册模式） */}
          {mode === "register" && (
            <div className="register-only-field">
              <label
                className="block text-xs font-[200] tracking-[0.15em] mb-1.5"
                style={{ color: "rgba(255,255,255,0.35)" }}
              >
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={MAX_USERNAME_LEN}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                           text-sm font-[200] tracking-[0.1em] outline-none
                           focus:border-white/25 focus:bg-white/8
                           transition-all duration-300"
                style={{ color: "rgba(255,255,255,0.8)" }}
                placeholder="2-30 位中文/字母/数字/下划线"
                required
              />
            </div>
          )}

          {/* 密码 */}
          <div>
            <label
              className="block text-xs font-[200] tracking-[0.15em] mb-1.5"
              style={{ color: "rgba(255,255,255,0.35)" }}
            >
              密码
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              maxLength={MAX_PASSWORD_LEN}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                         text-sm font-[200] tracking-[0.1em] outline-none
                         focus:border-white/25 focus:bg-white/8
                         transition-all duration-300"
              style={{ color: "rgba(255,255,255,0.8)" }}
              placeholder="········"
              required
            />
          </div>

          {/* 确认密码（仅注册模式） */}
          {mode === "register" && (
            <>
              <div className="register-only-field">
                <label
                  className="block text-xs font-[200] tracking-[0.15em] mb-1.5"
                  style={{ color: "rgba(255,255,255,0.35)" }}
                >
                  确认密码
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  maxLength={MAX_PASSWORD_LEN}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                             text-sm font-[200] tracking-[0.1em] outline-none
                             focus:border-white/25 focus:bg-white/8
                             transition-all duration-300"
                  style={{ color: "rgba(255,255,255,0.8)" }}
                  placeholder="再次输入密码"
                  required
                />
              </div>

              {/* 人机验证 */}
              <div className="register-only-field">
                <label
                  className="block text-xs font-[200] tracking-[0.15em] mb-1.5"
                  style={{ color: "rgba(255,255,255,0.35)" }}
                >
                  人机验证
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="text-sm font-[200] tracking-[0.15em] whitespace-nowrap select-none"
                    style={{ color: "rgba(255,255,255,0.6)" }}
                  >
                    {captchaA} + {captchaB} = ?
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value.replace(/\D/g, ""))}
                    maxLength={2}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5
                               text-sm font-[200] tracking-[0.1em] outline-none
                               focus:border-white/25 focus:bg-white/8
                               transition-all duration-300"
                    style={{ color: "rgba(255,255,255,0.8)" }}
                    placeholder="输入结果"
                    required
                  />
                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    className="text-[11px] font-[200] tracking-[0.1em] px-2.5 py-1 rounded-full
                               transition-all opacity-40 hover:opacity-70"
                    style={{ ...btnBaseStyle, color: "rgba(255,255,255,0.5)" }}
                  >
                    换一题
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 字段级校验提示 */}
          {fieldError && (
            <p
              className="text-[10px] font-[200] tracking-[0.1em]"
              style={{ color: "rgba(255,180,80,0.8)" }}
            >
              {fieldError}
            </p>
          )}

          {/* 错误提示 */}
          {error && (
            <p
              className="text-xs font-[200] tracking-[0.1em] text-center"
              style={{ color: "rgba(255,100,100,0.7)" }}
            >
              {error}
            </p>
          )}

          {/* 成功提示（注册完成后显示） */}
          {successMsg && (
            <p
              className="text-xs font-[200] tracking-[0.1em] text-center"
              style={{ color: "rgba(255,255,255,0.45)" }}
            >
              {successMsg}
            </p>
          )}

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 py-2.5 rounded-full text-base font-[200] tracking-[0.2em]
                       hover:bg-white/10 transition-all duration-300
                       disabled:opacity-30 flex items-center justify-center gap-2"
            style={{
              ...btnBaseStyle,
              color: "rgba(255,255,255,0.85)",
            }}
          >
            {mode === "register" ? <UserPlus size={16} /> : <LogIn size={16} />}
            {submitting
              ? (mode === "register" ? "注册中…" : "验证中…")
              : (mode === "register" ? "创建账号" : "进入")}
          </button>
        </form>

        {/* 底部提示 */}
        <p
          className="text-center text-[10px] font-[200] tracking-[0.15em] mt-6"
          style={{ color: "rgba(255,255,255,0.18)" }}
        >
          {mode === "register" ? "注册即登录，无需邮箱验证" : "安全存档终端 · 本地验证"}
        </p>
      </div>
    </div>
  );
}
