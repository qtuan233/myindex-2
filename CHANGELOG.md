# 更新日志

## v0.6.0 — Floating Card 3D · 浮动卡片 3D 交互系统（2026-06-12）

### 重大更新：Steam 风格 3D 卡片交互

浮动图片不再是平面元素，而是悬浮在空间中的实体卡片。鼠标移动时产生真实的 3D 倾斜、动态高光反射和空间深度感。

### 新增功能

#### 3D 倾斜
- **鼠标驱动**：鼠标靠近哪个角，哪个角下沉，对角线轻微抬起（±8deg）
- **透视空间**：`perspective(1000px)` + `transform-style: preserve-3d`
- **丝滑缓动**：rAF 循环中 lerp 0.12 系数平滑过渡
- **缩放反馈**：hover 时卡片微放大至 1.03

#### 动态高光层
- **跟随鼠标**：`radial-gradient` 圆心实时跟随鼠标位置移动
- **视差偏移**：高光层移动距离为鼠标位移的 120%，产生空间深度
- **极低调**：透明度仅 0.02，柔和不遮挡内容

#### Pointer Aura 联动
- **灵敏度增强**：光环 200px 内，3D 倾斜灵敏度 +10%
- **光晕增强**：光环靠近时光晕透明度最高 +0.08
- **距离衰减**：线性衰减，自然过渡

#### 入场动画
- **统一风格**：opacity 0→1 + scale 0.95→1，1.2s power2.out
- **延迟错峰**：多卡片依次入场，stagger 0.12s

#### 离开恢复
- **GSAP 归位**：鼠标离开后 0.5s 平滑回正（rotateX/Y → 0, scale → 1）
- **高光回中**：动态高光同步归位至中心

### 性能设计
- **零 re-render**：rAF 循环直接写 DOM `style.transform` / `style.background`
- **will-change**：预通知合成器 `will-change: transform`
- **事件节流**：仅 hover 期间运行 rAF，离开即停止
- **内存安全**：卸载时 cancelAnimationFrame + 移除全部事件监听 + 复位样式
- **prefers-reduced-motion**：完全跳过 3D 交互，仅显示静态卡片

### 新增文件（1 个）

| 路径 | 用途 |
|------|------|
| `src/components/scenes/FloatingImageCard.tsx` | Steam 风格 3D 交互卡片（rAF + DOM 直写 + GSAP 动画） |

### 修改文件（2 个）

- `src/components/scenes/SceneRenderer.tsx`：移除旧的本地 FloatingImageCard 函数，改为导入新组件；传递 `auraPosRef`；清理未使用的映射表
- `src/components/experience/Experience.tsx`：`renderScene` 新增 `auraPosRef` 参数，传递给 SceneRenderer

---

## v0.5.1 — Hero 时钟 + 图片删除 + 代码质量优化（2026-06-12）

### 新增功能

#### Hero 页实时时钟
- **仅登录可见**：Hero 页顶部显示实时时钟（HH:MM:SS），未登录不渲染
- **用户 ID 展示**：时钟下方显示当前用户 ID
- **iOS 毛玻璃文字**：`background-clip: text` 渐变文字质感，上亮下暗的自然光线感
- **组件**：[src/components/hero/Clock.tsx](src/components/hero/Clock.tsx)

#### 图片删除功能
- **权限控制**：仅上传者本人或管理员可删除
- **级联清理**：文件系统 → images.json → echoes.json → echo_likes.json → favorites.json 全链路删除
- **两步确认**：点击「删除」→「确认删除」+「取消」，防误操作
- **API**：`DELETE /api/images?storage_path=` — 新增接口

### 代码质量优化

#### 重复代码消除
- **sanitize() 提取**：4 个组件中的相同清洗函数提取至 `src/lib/sanitize.ts`
- **avatarColor() 提取**：2 个组件中的相同头像色函数提取至 `src/lib/sanitize.ts`

#### 未使用代码清理
- 移除 `user.ts` 中未使用的 `fetchUserAvatars()` 空函数
- `weather.ts` 中 `generateMoodSeed()` 去导出（仅内部使用）
- `GlassPanel.tsx` 中未使用的 `progress` prop
- `SceneProgress.tsx` 中未使用的 `total` prop
- `AuthProvider.tsx` 中未使用的 `_redirectTo` 参数
- `Experience.tsx` / `SceneRenderer.tsx` 中对应的调用处更新

#### Supabase 遗留引用清理
- 9 个文件中的 JSDoc 注释更新（Supabase → 本地存储）
- Announcement 组件中 3 处用户可见文本更新

#### Bug 修复
- `login/route.ts`：`(user as any).password_hash` 改为类型安全的 `UserRecord` 接口
- `id-generator.ts`：`nextId()` 增加 `Number.isFinite()` 防御，防止数据损坏时返回 NaN

### 新增文件（2 个）

| 路径 | 用途 |
|------|------|
| `src/components/hero/Clock.tsx` | Hero 页实时时钟 + 用户 ID |
| `src/lib/sanitize.ts` | 共享工具函数（sanitize + avatarColor） |

### 修改文件（18 个）

- `src/components/archive/EchoForm.tsx`：sanitize → 共享导入
- `src/components/archive/EchoList.tsx`：sanitize + avatarColor → 共享导入
- `src/components/archive/UploadPanel.tsx`：sanitize → 共享导入
- `src/components/archive/ArchiveView.tsx`：新增删除按钮 + 删除逻辑
- `src/components/auth/LoginOverlay.tsx`：sanitize → 共享导入；移除 _redirectTo 参数
- `src/components/user/ProfileView.tsx`：avatarColor → 共享导入
- `src/components/hero/HeroScene.tsx`：集成 Clock 组件
- `src/components/effects/GlassPanel.tsx`：移除未使用 progress prop
- `src/components/ui/SceneProgress.tsx`：移除未使用 total prop
- `src/components/scenes/SceneRenderer.tsx`：移除 progress 硬编码调用
- `src/components/experience/Experience.tsx`：移除 SceneProgress total 传参
- `src/components/auth/AuthProvider.tsx`：移除未使用 _redirectTo 参数
- `src/components/ui/Announcement.tsx`：3 处 Supabase 文本更新
- `src/lib/user.ts`：移除 fetchUserAvatars + 注释更新
- `src/lib/weather.ts`：generateMoodSeed 去导出
- `src/lib/id-generator.ts`：NaN 防御检查
- `src/lib/auth-local.ts` / `src/lib/imageAllocator.ts`：注释更新
- `src/app/api/*` 4 个路由：注释更新 + login 类型安全修复 + images DELETE 接口

---

## v0.5.0 — Pointer Aura System · 指针光环系统（2026-06-12）

### 重大更新：指针光环系统

光标不再只是一个光标。它现在是访客在网站世界中的"存在感"投射 —— 环境会对用户的移动产生微妙的反应。

### 新增功能

#### 指针光环层（Pointer Aura）
- **柔光光环**：跟随鼠标指针的径向渐变柔光，`blur(24px)` 高度模糊 + 极低透明度（9%-17%），不抢眼
- **惯性延迟**：光环以 lerp 系数 0.08 滞后于真实光标，产生"漂浮于世界之中"的自然感觉
- **颜色自适应**：25 种颜色组合（5 时段 × 5 天气），光环颜色随时间和天气动态变化
  - 夜晚 → 冷蓝 / 黎明 → 暖白 / 白天 → 中性白 / 黄昏 → 金橙 / 傍晚 → 深蓝
  - 雨天 → 蓝白冷调 / 雪天 → 银白 / 雾天 → 灰白
- **呼吸动画**：GSAP 驱动，极慢脉冲（4-6 秒周期，1.0 → 1.05 → 1.0），光环永不完全静止
- **鼠标离开消失**：`document.mouseleave` 事件触发淡出（0.3s CSS transition）

#### 粒子响应系统（WeatherCanvas 升级）
- **雨滴推开**：光环 150px 范围内雨滴产生横向偏移（力 0.3），纵向力仅 40%，保持雨的垂直视觉
- **雪花飘离**：雪花轻柔远离光环中心（力 0.15），模拟光环散发的温暖感
- **雾斑消融**：雾斑在光环附近透明度降低（中心处仅剩 10%，半径边缘恢复 100%），"拨开迷雾"

#### 性能设计
- **150px 影响半径**：仅范围内的粒子参与位移计算，最坏情况 400 粒子 O(n)
- **每帧单次读取**：光环位置在 rAF 循环顶部读取一次，不在粒子循环内重复访问 ref
- **零 re-render**：光环位置通过共享 `useRef` 传递，PointerAura 和 WeatherCanvas 均不触发 React 渲染
- **DOM 直写**：rAF 循环直接操作 `div.style.left/top/opacity`，绕过 React 调度

### 新增文件（2 个）

| 路径 | 用途 |
|------|------|
| `src/hooks/usePointerAura.ts` | 指针追踪 Hook：mousemove 监听、惯性平滑、rAF 写入共享 ref + DOM |
| `src/components/effects/PointerAura.tsx` | 光环渲染组件：径向渐变 div、GSAP 呼吸动画、25 项颜色映射表 |

### 修改文件（2 个）

- `src/components/effects/WeatherCanvas.tsx`：新增 `auraPosRef` prop + 雨/雪/雾 3 种粒子响应逻辑
- `src/components/experience/Experience.tsx`：新增 `auraPosRef` + 插入 `<PointerAura>`（z-6）+ 传递 ref

### z-index 分层更新

| z-index | 组件 | 变化 |
|---------|------|------|
| **6** | **PointerAura** | **新增：指针光环（粒子之上，色彩叠加之下）** |
| 5 | WeatherCanvas | 粒子响应升级 |

---

## v0.4.0 — 全局按钮样式统一（2026-06-12）

### 重大更新：按钮视觉统一

所有组件按钮的样式统一为导航栏同款 iOS 玻璃质感，文字适量放大。

### 核心变更

- **共享样式源**：创建 `src/lib/glassStyle.ts`，导出 `btnBaseStyle` 常量作为全局按钮样式唯一来源
- **12 个组件更新**：EnterButton、Experience、LoginOverlay、UploadPanel、EchoForm、EchoList、ArchiveView、ProfileView、ErrorBoundary、Announcement、WeatherPanel、WeatherIcon 全部替换为 `...btnBaseStyle`
- **NavButtons 引用**：本地定义的样式改为引用共享常量

### 字号调整

| 原字号 | 新字号 | 典型场景 |
|--------|--------|---------|
| `10px` | `11px` | 辅助按钮（人机验证、收藏、下载） |
| `11px` | `12px` / `xs` | 操作按钮（左上角、Echo 操作栏、天气面板） |
| `xs` (12px) | `sm` (14px) | 标签切换、表单按钮 |
| `sm` (14px) | `base` (16px) | 提交按钮、确认按钮 |
| `0.85rem` | `1rem` (16px) | ENTER 首页进入按钮 |

### 新增文件（1 个）

| 路径 | 用途 |
|------|------|
| `src/lib/glassStyle.ts` | 全局玻璃按钮样式常量（导航栏同款配方） |

### 修改文件（12 个）

- `src/components/ui/NavButtons.tsx`：本地样式 → 共享导入
- `src/components/hero/EnterButton.tsx`：`.glass` CSS 类 → `...btnBaseStyle`，字号 `0.85rem` → `1rem`，GSAP 移除 `backgroundColor` 动画
- `src/components/experience/Experience.tsx`：3 个按钮内联玻璃 → `...btnBaseStyle`，字号 `11px` → `xs`
- `src/components/auth/LoginOverlay.tsx`：关闭/标签/验证/提交全部更新，字号 `xs` → `sm` / `sm` → `base`
- `src/components/archive/UploadPanel.tsx`：关闭/文件标签/提交更新，字号 `xs` → `sm` / `sm` → `base`
- `src/components/archive/EchoForm.tsx`：登录/发送按钮更新
- `src/components/archive/EchoList.tsx`：删除/点赞/回复/展开/发送回复全部更新
- `src/components/archive/ArchiveView.tsx`：关闭/收藏/下载更新
- `src/components/user/ProfileView.tsx`：关闭/头像上传标签更新
- `src/components/ui/ErrorBoundary.tsx`：刷新按钮更新
- `src/components/ui/Announcement.tsx`：关闭/确认按钮更新
- `src/components/effects/WeatherPanel.tsx`：关闭/模式切换/芯片全部更新
- `src/components/effects/WeatherIcon.tsx`：玻璃样式对齐 `btnBaseStyle`

---

## v0.2.1 — 天气自定义与清理（2026-06-11）

### 新增：天气自定义面板
- **右上角天气图标可点击**：弹出玻璃态设置面板，支持两种模式
  - **同步天气模式**（默认）：`GET /api/weather` 实时获取当地天气数据，与之前一致
  - **手动选择模式**：跳过 API，自定义天气效果（晴/雨/雪/雾/雷暴）、强度（轻/中/强）、时段（夜/黎/昼/昏/暮）
- **设置持久化**：选择通过 `localStorage` 存储，刷新页面不丢失
- **时段可选**：默认跟随系统时间，也可手动指定（如白天暴风雪）
- **触达路径**：右上角天气图标 → 点击弹出面板（z-53），Esc 或点击外部关闭

### 移除：环境音频系统
- 删除 `AudioControl` 组件（`src/components/ui/AudioControl.tsx`）
- 清理 `Experience.tsx` 中的渲染和导入
- 清理 `config.ts` 类型中的 `audioPath` 字段
- 清理 `site.ts` 配置中的 `audioPath` 值

### 新增文件（1 个）

| 路径 | 用途 |
|------|------|
| `src/components/effects/WeatherPanel.tsx` | 天气设置玻璃面板 |

### 修改文件（5 个）

- `src/types/environment.ts`：新增 `WeatherMode`、`WeatherOverride` 类型
- `src/lib/weather.ts`：新增 `buildCustomAtmosphere()`、`getWeatherOverride()`、`setWeatherOverride()` 函数
- `src/hooks/useEnvironment.ts`：支持手动覆盖模式，暴露 `refresh` 方法
- `src/components/effects/WeatherIcon.tsx`：新增点击事件，集成 WeatherPanel
- `src/components/experience/Experience.tsx`：传递 `refresh` 回调

### 问题修复
- 音频文件 404：`/audio/ambient.mp3` 不存在导致控制台报错（已删除整个音频系统）
- Turbopack 脏缓存：旧进程（PID 42664）占用端口 3000，导致新服务器跳到 3003，旧服务器返回过时 chunk 的 500 错误

---

## v0.2.0 — 环境感知系统（2026-06-11）

### 重大更新：环境感知系统

网站现在能够感知时间、天气和氛围，每次访问呈现不同的视觉体验。

### 新增功能

#### 天气系统（P0）
- **右上角天气指示器**：玻璃态胶囊组件，显示天气图标（☀️/🌙/☁️/🌧/🌨/🌫/⛈），有网络时同步显示实时温度
- **天气粒子特效**：Canvas 2D 粒子系统，支持雨（80-400 滴）、雪（40-200 片）、雾（8-25 块）、雷暴（+ 随机闪白）四种效果，强度根据降水量（mm/h）动态分为轻/中/重三档
- **天气 API 代理**：`GET /api/weather?lat=&lon=`，5 分钟文件缓存，10 秒超时保护

#### 时间感知（P0）
- **五时段色彩分级**：夜晚/黎明/白天/黄昏/傍晚 — 通过 CSS `backdrop-filter` 和半透明叠加层自动切换（3 秒平滑过渡）
- **日出日落精度**：优先使用 API 返回的精确时间，无网络时回退到时钟推断（5-7 黎明、7-18 白天、18-20 黄昏、20-5 夜晚）

#### 氛围引擎（P1）
- **天气 × 时间协调**：不同天气效果叠加对应色彩修饰（雾降对比度、雨降亮度、雪提亮度、雷暴加暗影）
- **自动强度分级**：WMO 天气码 0-99 全覆盖 → 11 种 WMO 码范围映射为 5 种效果类型

#### 情绪系统（P2）
- **每次访问的微妙变化**：`sessionStorage` 随机种子（0-1），叠加层不透明度 ±5% 随机浮动
- **会话内一致**：同一标签页内情绪不变，关闭后重新生成

### 技术亮点

- **零新增依赖**：全部基于现有 `lucide-react` 图标和 2D Canvas API
- **多层优雅降级**：API 不可达 → 纯时间模式（时间段色彩 + 对应图标）；定位被拒 → 默认坐标；prefers-reduced-motion → 跳过动画和粒子
- **纯函数库**：`src/lib/weather.ts` 无副作用，WMO 码映射、色彩表、情绪推导全部可独立单元测试

### 新增文件（7 个）

| 路径 | 用途 |
|------|------|
| `src/types/environment.ts` | 环境系统类型定义（`Atmosphere`、`WeatherData` 等） |
| `src/lib/weather.ts` | 纯逻辑库（WMO 映射、时间段计算、氛围推导） |
| `src/app/api/weather/route.ts` | 天气 API 代理（Open-Meteo + 缓存） |
| `src/hooks/useEnvironment.ts` | 客户端编排 Hook（定位 → 天气 → 氛围） |
| `src/components/effects/WeatherIcon.tsx` | 右上角天气指示器 |
| `src/components/effects/AtmosphereOverlay.tsx` | CSS 色彩分级叠加层 |
| `src/components/effects/WeatherCanvas.tsx` | Canvas 天气粒子系统 |

### 修改文件（2 个）

- `src/components/experience/Experience.tsx`：集成 3 个新组件 + `useEnvironment` Hook（仅添加，不修改现有逻辑）
- `src/lib/weather.ts`：添加 `deriveTimeOnlyAtmosphere` 回退函数

### z-index 分层

| 层级 | 组件 |
|------|------|
| 200 | Announcement（公告弹窗） |
| 150 | Toast（登录提示） |
| 120 | ProfileView（用户画像） |
| 110 | UploadPanel（上传面板） |
| 100 | ArchiveView、LoginOverlay |
| 80 | NavButtons（方向键） |
| 50 | WeatherIcon、登录按钮、SceneProgress |
| **25** | **AtmosphereOverlay（色彩叠加）** |
| **5** | **WeatherCanvas（天气粒子）** |
| 0 | ParticleField（环境粒子） |

---

## v0.1.0 — Supabase → 本地存储迁移（2026-06-11）

### 破坏性变更

- 数据存储从 Supabase 迁移至本地 JSON 文件系统
- 不再依赖任何外部数据库或云服务

### 新增

- **13 个 API 路由**：认证（login/register/logout/session）、图片（images/pool）、回声（echoes + like）、收藏、用户画像、上传
- **本地认证系统**：bcryptjs 密码哈希 + jose JWT cookie 方案
- **JSON 原子存储**：`.tmp` + `rename` 模式，防止并发写入损坏

### 修改

- `AuthProvider.tsx`：Supabase Auth → API fetch，接口兼容
- `ArchiveView.tsx`：5 个并行 Supabase 查询 → 并行 fetch
- `EchoList.tsx`、`EchoForm.tsx`、`UploadPanel.tsx`：Supabase 调用 → API 调用
- `Experience.tsx`：图片池加载改为 API

### 移除

- `@supabase/ssr`、`@supabase/supabase-js` 依赖
- `src/lib/supabase.ts`、`sql/` 目录

### 问题修复

- 局域网访问：`next start -H 0.0.0.0` + 旧进程清理
- 上传图片显示异常：`/uploads/` 路径改用原生 `<img>`
- 评论不显示：`EchoForm` 现在同时传递 `imageId` 和 `storagePath`
- `liked_by_user` 始终为 `false`：GET 路由增加可选认证
- 连续删除回声阻塞：`deletingId` 重置修复

---

## 历史版本（Supabase 架构时代）

以下版本基于旧 Supabase 架构，已于 v0.1.0 迁移至本地存储。

---

### v0.3.3 — 无限循环与上传重构（2026-06-10）

**新增：**
- 删除尾页，场景改为无限循环（场景 6 → 场景 1，永无止境）
- 未录入图片新增评论输入框（占位文字：「十四行诗」），提交回声自动归档
- 登录用户自主上传图片按钮（左上角「上传」，与登录/退出按钮并列）
- 登录/注册面板「砖块伸缩」高度过渡动画
- 表单字段淡入淡出 + 错峰滑动动画

**优化：**
- 「录入此图片」逻辑迁移至主页面「上传」按钮（原存档页入口移除）
- 导航栏圆点从 8 个精简为 7 个（去掉尾页点位）

**文件变更：**
- `src/components/experience/Experience.tsx` — 删除尾页引用 + 无限循环 + 上传按钮
- `src/components/ui/NavButtons.tsx` — 移除尾页判断逻辑，前进按钮始终显示
- `src/components/ui/SceneProgress.tsx` — 圆点数 8→7，移除尾页属性
- `src/components/archive/ArchiveView.tsx` — 移除「录入此图片」+ 上传面板引用 + 未录入回声表单
- `src/components/archive/EchoForm.tsx` — 新增存储路径 / 占位文字可选属性，自动创建记录
- `src/components/auth/LoginOverlay.tsx` — 模式切换高度动画 + 字段错峰淡入

---

### v0.3.2 — 用户名注册与人机验证（2026-06-10）

**新增：**
- 注册表单新增「用户名」字段（2-30 位，中文/字母/数字/下划线）
- 注册表单新增人机验证（简单算术题，答错自动刷新）
- 首次访问公告栏（玻璃面板，按版本分组展示更新内容，可滚动）
- 公告栏与使用教程文档更新日志同步

**问题修复：**
- 修复注册时方向键在输入框中触发场景切换
- 修复放弃注册后页面冻结（动画依赖缺失）
- 修复邮箱确认链接跳转地址

**文件变更：**
- `src/components/auth/LoginOverlay.tsx` — 用户名字段 + 人机验证 + 动画修复
- `src/components/auth/AuthProvider.tsx` — 注册支持用户元数据传递用户名
- `src/components/ui/Announcement.tsx` — 新建公告栏组件
- `src/components/experience/Experience.tsx` — 键盘焦点检测 + 公告栏挂载

---

### v0.3.1 — 问题修复与安全加固（2026-06-10）

**问题修复：**
- 修复注册/登录时按方向键触发场景切换的问题（输入框焦点时不再拦截方向键）
- 修复邮箱确认链接打不开：注册新增跳转地址参数指向当前站点

**新增：**
- 注册成功后显示「确认邮件已发送」玻璃弹窗（含邮箱地址、邮件图标）
- 5 分钟倒计时：超时未确认 → 自动清理注册，切回登录模式
- 「放弃注册」按钮：主动取消等待，切回登录模式
- 关闭面板：在等待确认状态时关闭 → 视为放弃注册
- 切换至登录模式：在等待确认状态时 → 视为放弃注册

**安全加固：**
- 所有输入框添加 `maxLength` 前端限制
- 所有提交数据经 `sanitize()` 清洗：去首尾空白、过滤控制字符（`\x00-\x1F`、`\x7F`）、截断超长
- 邮箱格式前端校验（正则匹配）
- 上传文件类型白名单（仅 JPEG / PNG / WebP / GIF / AVIF）
- 上传文件大小限制（50 MB）
- 上传文件名安全处理（非字母数字替换为下划线 + 截断）
- Supabase SDK 自动参数化查询（所有数据库操作无原始 SQL）

**文件变更：**
- `src/components/experience/Experience.tsx` — 键盘事件加焦点检测
- `src/components/auth/LoginOverlay.tsx` — 完整重写（成功弹窗 + 倒计时 + 清洗）
- `src/components/auth/AuthProvider.tsx` — 注册支持跳转地址
- `src/components/archive/UploadPanel.tsx` — 输入清洗 + 文件校验 + maxLength
- `src/components/archive/EchoForm.tsx` — 输入清洗 + maxLength

---

### v0.3.0 — 界面汉化与注册强化（2026-06-09）

**新增：**
- 全站 UI 汉化（所有按钮、标签、提示文字改为中文）
- 注册密码规则：≥8 位、须含数字或符号
- 注册时二次密码确认
- 密码实时校验提示（黄色警告文字）
- 存档页上滑滚轮退出

**优化：**
- 左上角登录按钮质感对齐导航栏（同款 iOS 玻璃配方）
- 登录面板全面升级为导航栏同款玻璃质感
- 进入按钮文字汉化：「ENTER」→「进入」
- 尾页场景文字汉化
- 上传面板所有字段标签和占位文字汉化
- 回声列表 / 回声表单汉化

**文件变更：**
- `src/components/auth/LoginOverlay.tsx` — 完整重写
- `src/components/auth/AuthProvider.tsx` — 新增注册方法
- `src/components/experience/Experience.tsx` — 按钮质感 + 汉化
- `src/components/hero/EnterButton.tsx` — 汉化
- `src/components/scenes/SceneRenderer.tsx` — 汉化
- `src/components/archive/ArchiveView.tsx` — 汉化 + 上滑退出
- `src/components/archive/UploadPanel.tsx` — 汉化
- `src/components/archive/EchoList.tsx` — 汉化
- `src/components/archive/EchoForm.tsx` — 汉化
- `src/config/site.ts` — 尾页文字汉化

---

### v0.2.0 — 身份与存档系统（2026-06-09）

**新增：**
- Supabase 集成（认证 + 数据库 + 存储）
- AuthProvider 认证上下文
- LoginOverlay 玻璃登录面板（登录/注册双模式）
- ArchiveView 存档详情覆盖层
- EchoList 回声列表
- EchoForm 回声留言表单
- UploadPanel 会员上传面板（玻璃表单）
- SceneRenderer 点击/滚轮进入存档
- 存档过渡动画（场景缩小模糊 + 面板滑入）
- 未录入图片提示 + 录入入口

**数据库：**
- `images` 表：图片元数据（标题、作者、日期、来源、描述、地点、氛围、引用）
- `echoes` 表：回声留言（图片关联、访客名称、内容、用户关联）

**权限：**
- 访客：浏览、阅读回声、留下回声
- 会员（登录后）：上传图片、管理自己的内容

**新增文件：**
- `src/lib/supabase.ts` — Supabase 客户端（含服务端渲染空壳）
- `src/components/auth/AuthProvider.tsx` — 认证上下文
- `src/components/auth/LoginOverlay.tsx` — 登录面板
- `src/components/archive/ArchiveView.tsx` — 存档覆盖层
- `src/components/archive/EchoList.tsx` — 回声列表
- `src/components/archive/EchoForm.tsx` — 回声表单
- `src/components/archive/UploadPanel.tsx` — 上传面板
- `src/types/config.ts` — ArchiveItem / Echo 类型

**修改文件：**
- `src/components/experience/Experience.tsx` — 存档模式状态
- `src/components/scenes/SceneRenderer.tsx` — 存档入口

**新增依赖：**
- `@supabase/supabase-js` `@supabase/ssr`

---

### v0.1.0 — 视觉网站初版（2026-06-08）

**新增：**
- Next.js 15 App Router + TypeScript 项目初始化
- Tailwind CSS v4 样式系统
- GSAP 动画引擎集成
- 8 场景点击式导航（首页 → 6 个场景 → 尾页）
- 场景切换 GSAP 交叉淡入淡出动画（0.35s 淡出 + 0.65s 淡入）
- Three.js 原生粒子系统（180 粒子，上浮 + 横向波动）
- 全局图片分配器（单例洗牌池，不重复随机）
- iOS 风格顶部导航栏（8 圆点玻璃胶囊）
- 实体玻璃导航按钮（左右箭头，悬停发光）
- 首页场景：GSAP 逐字动画标题 + 呼吸脉冲按钮
- 场景渲染器：随机背景 + 浮动卡片 + 引用文字
- 尾页场景：缓慢淡入文字 + 联系方式
- 键盘导航（方向键 / 回车 / 空格）
- 玻璃拟态（Glassmorphism）视觉系统
- 局域网访问支持

**修复：**
- 修复图片黑屏问题（`public/img/` 路径错误 → 移到正确位置）
- 修复随机图片重复（懒初始化 + 全局单例分配器）
- 修复主图不随机（React key 强制重挂载）
- 修复严格模式双重调用（useRef + 条件判断）
- 修复局域网黑屏（开发源白名单配置）
- 修复服务端渲染构建崩溃（Supabase 空壳客户端）
- 优化切换动画（从黑屏过渡改为直接交叉淡入淡出）

**新增文件：**
- 项目初始化（Next.js + TypeScript + Tailwind CSS v4）
- `src/components/experience/Experience.tsx` — 主协调器
- `src/components/scenes/SceneRenderer.tsx` — 场景渲染器
- `src/components/hero/HeroScene.tsx` + 子组件
- `src/components/ending/EndingScene.tsx`
- `src/components/effects/ParticleField.tsx` — Three.js 粒子
- `src/components/ui/SceneProgress.tsx` — 导航栏
- `src/components/ui/NavButtons.tsx` — 导航按钮
- `src/lib/imageAllocator.ts` — 图片分配器
- `src/config/scenes.ts` — 场景配置
- `src/config/site.ts` — 站点配置
- `scripts/scan-images.cjs` — 图片扫描脚本
