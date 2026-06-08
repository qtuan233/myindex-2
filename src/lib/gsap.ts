/**
 * GSAP + ScrollTrigger 插件注册
 *
 * 在 Experience.tsx 中一次性导入此文件，
 * 确保 ScrollTrigger 在整个应用中可用。
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// 注册 ScrollTrigger 插件
gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
