/**
 * 主页面 —— 服务端组件
 *
 * 渲染 ExperienceWrapper（客户端组件），
 * 由后者负责加载依赖浏览器 API 的 Experience 组件。
 */

import ExperienceWrapper from "./ExperienceWrapper";

export default function Home() {
  return <ExperienceWrapper />;
}
