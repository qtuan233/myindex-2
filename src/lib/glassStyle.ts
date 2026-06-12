/**
 * 导航栏同款玻璃按钮样式 —— 全局按钮样式统一来源
 *
 * 所有交互按钮统一使用此样式，确保视觉一致性。
 * 与 NavButtons.tsx 的 btnBaseStyle 完全一致。
 */

export const btnBaseStyle = {
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)",
  backdropFilter: "blur(24px) saturate(200%)",
  WebkitBackdropFilter: "blur(24px) saturate(200%)",
  boxShadow:
    "0 2px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.1)",
  border: "1px solid rgba(255,255,255,0.08)",
};
