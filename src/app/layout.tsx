import type { Metadata } from "next";
import { Noto_Serif_SC } from "next/font/google";
import "./globals.css";

/**
 * Noto Serif SC —— 中文衬线字体
 * 拥有极细字重（200），适合电影级排版
 */
const notoSerifSC = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "700"],
  variable: "--font-noto-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "QTTQ — 记录 · 分享 · 探索",
  description: "进入一个人的世界。",
  // 禁止搜索引擎索引（个人沉浸体验站）
  robots: "noindex, nofollow",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${notoSerifSC.variable} h-full`}
      // Lenis 自行管理滚动，禁用浏览器默认滚动条
      style={{ overflow: "hidden" }}
    >
      <body className="h-full bg-black text-white antialiased">
        {children}
      </body>
    </html>
  );
}
