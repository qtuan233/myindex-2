/**
 * 站点全局配置
 *
 * 网站标题、副标题、联系方式、结束语等核心文字内容。
 */

import type { SiteConfig } from "@/types/config";

export const SITE_CONFIG: SiteConfig = {
  title: "QTTQ",
  subtitle: "记录 · 分享 · 探索",

  contact: {
    email: "hello@qttq.me",
    github: "https://github.com/qttq",
    other: [],
  },

  ending: {
    line1: "感谢到访",
    line2: "后会有期",
  },
};
