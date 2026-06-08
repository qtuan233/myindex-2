/**
 * 场景定义
 *
 * - imageSlot：指定固定背景图（可选，省略则随机从图片池选取）
 * - randomFloatingCount：随机浮动图数量（从图片池随机选取）
 * - floatingImages：指定具体浮动图（可选，与 randomFloatingCount 可共存）
 * - quote / glassPanel：文字内容
 */

import type { SceneConfig } from "@/types/config";

export const SCENES: SceneConfig[] = [
  {
    id: "scene-01",
    // 背景图随机、2 张随机浮动图
    randomFloatingCount: 2,
    quote: "有些瞬间值得被时间留下。",
  },
  {
    id: "scene-02",
    randomFloatingCount: 1,
    glassPanel: {
      text: "城市在黄昏里呼吸。",
      position: "bottom-right",
    },
  },
  {
    id: "scene-03",
    randomFloatingCount: 2,
    quote: "风会记住来时的方向。",
  },
  {
    id: "scene-04",
    randomFloatingCount: 1,
    glassPanel: {
      text: "光是时间的影子。",
      position: "top-left",
    },
    floatingImages: [
      {
        src: "/img/djj-2.jpg",
        alt: "固定图",
        position: "top-right",
        size: "medium",
      },
    ],
  },
  {
    id: "scene-05",
    randomFloatingCount: 3,
    quote: "每一帧都是过往。",
  },
  {
    id: "scene-06",
    randomFloatingCount: 1,
    glassPanel: {
      text: "在世界安静下来的那一刻。",
      position: "center",
    },
  },
];
