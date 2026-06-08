/**
 * 网站配置类型定义
 * 所有图片路径、文字内容、场景定义的唯一类型来源
 */

/** 图片槽位定义 */
export interface ImageSlot {
  /** 相对于 /public 的图片路径 */
  src: string;
  /** 图片替代文本 */
  alt: string;
  /** 可选：next/image 的模糊占位符 (base64) */
  blurDataURL?: string;
}

/** 所有图片槽位的键名 */
export type ImageSlotKey =
  | "hero"
  | "scene01"
  | "scene02"
  | "scene03"
  | "scene04"
  | "scene05"
  | "scene06"
  | "ending";

/** 图片配置映射 */
export type ImageConfig = Record<ImageSlotKey, ImageSlot>;

/** 浮动图片位置（覆盖层） */
export type FloatingPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "center";

/** 浮动图片尺寸 */
export type FloatingSize = "small" | "medium" | "large";

/** 场景中的浮动覆盖图片 */
export interface FloatingImage {
  /** 图片路径（相对于 /public） */
  src: string;
  /** 替代文本 */
  alt: string;
  /** 在场景中的位置 */
  position: FloatingPosition;
  /** 图片尺寸 */
  size?: FloatingSize;
}

/** 玻璃面板位置 */
export type GlassPanelPosition = FloatingPosition;

/** 玻璃面板配置 */
export interface GlassPanelConfig {
  /** 面板内显示的文字 */
  text: string;
  /** 面板位置 */
  position: GlassPanelPosition;
}

/** 单个场景配置 */
export interface SceneConfig {
  /** 场景唯一标识 */
  id: string;
  /** 对应 images.ts 中的图片槽位键名（全屏背景）。省略则从图片池中随机选取 */
  imageSlot?: ImageSlotKey;
  /** 可选：随机浮动图片数量（从图片池中随机选取） */
  randomFloatingCount?: number;
  /** 可选：场景中显示的额外浮动图片（指定具体图片） */
  floatingImages?: FloatingImage[];
  /** 可选：场景中显示的引用文字（1-2行） */
  quote?: string;
  /** 可选：浮动玻璃面板 */
  glassPanel?: GlassPanelConfig;
}

/** 联系方式配置 */
export interface ContactConfig {
  /** 邮箱地址 */
  email: string;
  /** GitHub 主页 URL */
  github: string;
  /** 其他链接 */
  other: Array<{ label: string; url: string }>;
}

/** 结束场景配置 */
export interface EndingConfig {
  /** 第一行文字 */
  line1: string;
  /** 第二行文字 */
  line2: string;
}

/** 站点全局配置 */
export interface SiteConfig {
  /** 网站标题 */
  title: string;
  /** 网站副标题 */
  subtitle: string;
  /** 联系方式 */
  contact: ContactConfig;
  /** 音频文件路径 */
  audioPath: string;
  /** 结束场景文字 */
  ending: EndingConfig;
}
