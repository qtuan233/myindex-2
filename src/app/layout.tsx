import type { Metadata } from "next";
import { Noto_Serif_SC } from "next/font/google";
import { Providers } from "./Providers";
import "./globals.css";
import Script from "next/script";

/** Noto Serif SC —— 中文衬线字体，极细字重 */
const notoSerifSC = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "700"],
  variable: "--font-noto-serif",
  display: "swap",
  preload: false, // 关闭 preload，避免局域网下 woff2 预加载警告
});

export const metadata: Metadata = {
  title: "QTTQ — 记录 · 分享 · 探索",
  description: "进入一个人的世界。",
  robots: "noindex, nofollow",
  metadataBase: new URL("http://localhost:3000"),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={`${notoSerifSC.variable} h-full`}>
      <body className="h-full bg-black text-white antialiased">
        <Providers>{children}</Providers>
        {/* 诊断脚本：确认客户端 JS 已执行 */}
        <Script id="qttq-diag" strategy="afterInteractive">
          {`console.log("[QTTQ] JS 已执行 — " + new Date().toISOString())`}
        </Script>
      </body>
    </html>
  );
}
