/**
 * 图片配置 —— 网站所有图片的单一真相源
 *
 * 更换图片只需修改此文件，无需改动任何组件。
 * 所有图片放在 /public/images/ 目录下。
 *
 * 暂用占位图服务生成图片，部署时替换为实际照片。
 */

import type { ImageConfig } from "@/types/config";

export const IMAGES: ImageConfig = {
  hero: {
    src: "/img/djj-1.jpg",
    alt: "Hero 背景",
  },
  scene01: {
    src: "/img/swgq-1.jpg",
    alt: "场景 01",
  },
  scene02: {
    src: "/img/swgq-2.jpg",
    alt: "场景 02",
  },
  scene03: {
    src: "/img/djj-1.jpg",
    alt: "场景 03",
  },
  scene04: {
    src: "/img/djj-2.jpg",
    alt: "场景 04",
  },
  scene05: {
    src: "/img/swgq-1.jpg",
    alt: "场景 05",
  },
  scene06: {
    src: "/img/swgq-2.jpg",
    alt: "场景 06",
  },
  ending: {
    src: "/img/djj-2.jpg",
    alt: "结束场景",
  },
} as const;
