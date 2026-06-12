/**
 * weather.ts —— 天气和时间纯逻辑映射
 *
 * 所有函数均为纯函数，无副作用，不依赖浏览器 API。
 * 可独立于 React 进行单元测试。
 */

import type {
  Atmosphere,
  AtmosphereEffect,
  AtmosphereIntensity,
  TimeOfDay,
  WeatherData,
  WeatherOverride,
} from "@/types/environment";

/* ================================================================
 * WMO 天气码 → 效果 + 强度 映射
 * ================================================================ */

/** 强度阈值（mm/h） */
const LIGHT_THRESHOLD = 1.0;
const HEAVY_THRESHOLD = 4.0;

export function mapWeatherCodeToEffect(
  code: number,
  precipitationMm: number = 0
): { effect: AtmosphereEffect; intensity: AtmosphereIntensity } {
  // 晴 / 多云
  if (code >= 0 && code <= 3) {
    return { effect: "clear", intensity: "light" };
  }

  // 雾
  if (code === 45 || code === 48) {
    return {
      effect: "fog",
      intensity: precipIntensity(precipitationMm),
    };
  }

  // 毛毛雨 / 冻毛毛雨
  if (code >= 51 && code <= 57) {
    // 毛毛雨始终偏轻
    const intensity = code === 55 || code === 57 ? "medium" : "light";
    return { effect: "rain", intensity };
  }

  // 雨 / 冻雨
  if (code >= 61 && code <= 67) {
    if (code === 65 || code === 67) return { effect: "rain", intensity: "heavy" };
    if (code === 63 || code === 66) return { effect: "rain", intensity: "medium" };
    return { effect: "rain", intensity: "light" };
  }

  // 雪
  if (code >= 71 && code <= 77) {
    if (code === 75) return { effect: "snow", intensity: "heavy" };
    if (code === 73) return { effect: "snow", intensity: "medium" };
    return { effect: "snow", intensity: "light" };
  }

  // 阵雨
  if (code >= 80 && code <= 82) {
    if (code === 82) return { effect: "rain", intensity: "heavy" };
    if (code === 81) return { effect: "rain", intensity: "medium" };
    return { effect: "rain", intensity: "light" };
  }

  // 阵雪
  if (code === 85 || code === 86) {
    return {
      effect: "snow",
      intensity: code === 86 ? "heavy" : "light",
    };
  }

  // 雷暴
  if (code >= 95 && code <= 99) {
    return {
      effect: "thunderstorm",
      intensity: precipitationMm < 2 ? "medium" : "heavy",
    };
  }

  // 未知码 → 默认晴
  return { effect: "clear", intensity: "light" };
}

/** 根据降水量判断强度 */
function precipIntensity(mm: number): AtmosphereIntensity {
  if (mm < LIGHT_THRESHOLD) return "light";
  if (mm < HEAVY_THRESHOLD) return "medium";
  return "heavy";
}

/* ================================================================
 * 时间感知
 * ================================================================ */

/**
 * 根据当前时间和日出日落计算时段。
 * sunrise/sunset 格式为 "HH:MM"。
 */
export function computeTimeOfDay(
  nowMs: number,
  sunrise: string,
  sunset: string
): TimeOfDay {
  const now = new Date(nowMs);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const sunriseMin = parseTimeStr(sunrise); // e.g. "06:30" → 390
  const sunsetMin = parseTimeStr(sunset);   // e.g. "19:30" → 1170

  // 如果解析失败，回退到时钟推断
  if (sunriseMin < 0 || sunsetMin < 0) {
    return fallbackTimeOfDay(now.getHours());
  }

  // 日出前 30 分钟到日出后 60 分钟 → 黎明
  if (currentMinutes >= sunriseMin - 30 && currentMinutes < sunriseMin + 60) {
    return "dawn";
  }
  // 日落后 30 分钟到日出前 30 分钟 → 夜晚
  if (currentMinutes >= sunsetMin + 30 || currentMinutes < sunriseMin - 30) {
    return "night";
  }
  // 日落前 60 分钟到日落后 30 分钟 → 黄昏
  if (currentMinutes >= sunsetMin - 60 && currentMinutes < sunsetMin + 30) {
    return "dusk";
  }
  // 日出后 60 分钟到日落前 60 分钟 → 白天
  if (currentMinutes >= sunriseMin + 60 && currentMinutes < sunsetMin - 60) {
    return "day";
  }
  // 过渡带（日落前 60min 之外但已经过了正午） → 傍晚
  return "evening";
}

/** 解析 "HH:MM" 为分钟数 */
function parseTimeStr(time: string): number {
  const [h, m] = time.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return -1;
  return h * 60 + m;
}

/** 无日出日落数据时的回退推断 */
function fallbackTimeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 18) return "day";
  if (hour >= 18 && hour < 20) return "dusk";
  return "night";
}

/* ================================================================
 * 色彩分级表
 * ================================================================ */

/** 时间段 → backdrop-filter */
const TIME_FILTER: Record<TimeOfDay, string> = {
  night:   "brightness(0.75) contrast(1.05) saturate(0.80)",
  dawn:    "brightness(0.90) contrast(1.02) saturate(0.90)",
  day:     "none",
  dusk:    "brightness(0.90) contrast(1.02) saturate(0.95)",
  evening: "brightness(0.80) contrast(1.08) saturate(0.85)",
};

/** 时间段 → 基础叠加色 */
const TIME_OVERLAY: Record<TimeOfDay, string> = {
  night:   "rgba(5,5,20,0.35)",
  dawn:    "rgba(60,30,20,0.15)",
  day:     "transparent",
  dusk:    "rgba(40,20,10,0.20)",
  evening: "rgba(10,5,25,0.30)",
};

/** 天气效果 → 滤镜追加 + 叠加色混合 */
const WEATHER_MODIFIER: Record<
  AtmosphereEffect,
  { filterAppend?: string; overlay: string }
> = {
  clear:        { overlay: "" },
  fog:          { filterAppend: " contrast(0.85)", overlay: "rgba(200,200,210,0.15)" },
  rain:         { overlay: "rgba(20,20,40,0.20)" },
  snow:         { overlay: "rgba(220,225,240,0.12)" },
  thunderstorm: { overlay: "rgba(20,20,40,0.28)" },
};

/** 雨/雪天气下额外降低/提高亮度 */
const WEATHER_BRIGHTNESS: Record<AtmosphereEffect, string> = {
  clear:        "",
  fog:          "",
  rain:         " brightness(0.90)",
  snow:         " brightness(1.05)",
  thunderstorm: " brightness(0.85)",
};

/* ================================================================
 * 氛围推导
 * ================================================================ */

/**
 * 合并天气 + 时间 + 情绪 → 最终氛围状态。
 * moodSeed: 0-1 随机值，影响所有叠加层的不透明度（±5%）。
 */
export function deriveAtmosphere(
  weather: WeatherData,
  timeOfDay: TimeOfDay,
  moodSeed: number
): Atmosphere {
  const { effect, intensity } = mapWeatherCodeToEffect(
    weather.weatherCode,
    weather.precipitation
  );

  // 1. 基础色彩（时间段）
  let cssFilter = TIME_FILTER[timeOfDay];
  let overlayColor = TIME_OVERLAY[timeOfDay];

  // 2. 天气亮度修饰
  const brightMod = WEATHER_BRIGHTNESS[effect];
  if (brightMod && cssFilter !== "none") {
    cssFilter = brightMod + (cssFilter === "none" ? "" : " " + cssFilter.replace(/^brightness\([\d.]+\)\s*/, ""));
  } else if (brightMod && cssFilter === "none") {
    cssFilter = brightMod.trim();
  }

  // 3. 天气滤镜追加（雾的 contrast）
  const weatherMod = WEATHER_MODIFIER[effect];
  if (weatherMod.filterAppend && cssFilter !== "none") {
    cssFilter += weatherMod.filterAppend;
  }

  // 4. 天气叠加色混合
  if (weatherMod.overlay && overlayColor !== "transparent") {
    overlayColor = blendOverlay(overlayColor, weatherMod.overlay);
  } else if (weatherMod.overlay) {
    overlayColor = weatherMod.overlay;
  }

  // 5. 情绪微调：不透明度 × (0.9 + moodSeed * 0.2)
  if (overlayColor !== "transparent") {
    overlayColor = applyMood(overlayColor, moodSeed);
  }

  return {
    weatherCode: weather.weatherCode,
    weatherEffect: effect,
    intensity,
    timeOfDay,
    temperature: weather.temperature,
    isDay: weather.isDay,
    cssFilter,
    overlayColor,
    moodSeed,
  };
}

/**
 * 无网络时的时间回退——仅基于当前时间生成氛围。
 * 天气效果设为"晴"，仅保留时间色彩。
 */
export function deriveTimeOnlyAtmosphere(moodSeed: number): Atmosphere {
  const now = new Date();
  const hour = now.getHours();
  const timeOfDay = fallbackTimeOfDay(hour);

  let cssFilter = TIME_FILTER[timeOfDay];
  let overlayColor = TIME_OVERLAY[timeOfDay];

  // 情绪微调
  if (overlayColor !== "transparent") {
    overlayColor = applyMood(overlayColor, moodSeed);
  }

  return {
    weatherCode: 0,
    weatherEffect: "clear",
    intensity: "light",
    timeOfDay,
    temperature: 0, // 无网络时无温度数据
    isDay: timeOfDay === "day" || timeOfDay === "dawn" || timeOfDay === "dusk",
    cssFilter,
    overlayColor,
    moodSeed,
  };
}

/** 混合两个 rgba 叠加色（取平均 rgb + 叠加不透明度） */
function blendOverlay(base: string, mix: string): string {
  const b = parseRgba(base);
  const m = parseRgba(mix);
  if (!b || !m) return base;

  const r = Math.round((b.r + m.r) / 2);
  const g = Math.round((b.g + m.g) / 2);
  const bl = Math.round((b.b + m.b) / 2);
  const a = Math.min(1, b.a + m.a);
  return `rgba(${r},${g},${bl},${a.toFixed(2)})`;
}

/** 解析 rgba 字符串 */
function parseRgba(s: string): { r: number; g: number; b: number; a: number } | null {
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return {
    r: parseInt(m[1], 10),
    g: parseInt(m[2], 10),
    b: parseInt(m[3], 10),
    a: m[4] ? parseFloat(m[4]) : 1,
  };
}

/** 将 moodSeed 应用到叠加色的透明度 */
function applyMood(rgba: string, moodSeed: number): string {
  const c = parseRgba(rgba);
  if (!c) return rgba;
  const multiplier = 0.9 + moodSeed * 0.2;
  const newAlpha = Math.min(1, Math.max(0, c.a * multiplier));
  return `rgba(${c.r},${c.g},${c.b},${newAlpha.toFixed(3)})`;
}

/* ================================================================
 * 情绪种子
 * ================================================================ */

/** 生成 0-1 随机情绪种子 */
function generateMoodSeed(): number {
  return Math.random();
}

/**
 * 根据手动覆盖配置构建完整 Atmosphere。
 * 当用户手动选择天气效果时调用，跳过 API 数据。
 */
export function buildCustomAtmosphere(
  override: WeatherOverride,
  moodSeed: number
): Atmosphere {
  const now = new Date();
  const timeOfDay =
    override.timeOfDay ?? fallbackTimeOfDay(now.getHours());

  const { effect, intensity } = override;

  // 1. 基础色彩（时间段）
  let cssFilter = TIME_FILTER[timeOfDay];
  let overlayColor = TIME_OVERLAY[timeOfDay];

  // 2. 天气亮度修饰
  const brightMod = WEATHER_BRIGHTNESS[effect];
  if (brightMod && cssFilter !== "none") {
    cssFilter = brightMod + (cssFilter === "none" ? "" : " " + cssFilter.replace(/^brightness\([\d.]+\)\s*/, ""));
  } else if (brightMod && cssFilter === "none") {
    cssFilter = brightMod.trim();
  }

  // 3. 天气滤镜追加
  const weatherMod = WEATHER_MODIFIER[effect];
  if (weatherMod.filterAppend && cssFilter !== "none") {
    cssFilter += weatherMod.filterAppend;
  }

  // 4. 天气叠加色混合
  if (weatherMod.overlay && overlayColor !== "transparent") {
    overlayColor = blendOverlay(overlayColor, weatherMod.overlay);
  } else if (weatherMod.overlay) {
    overlayColor = weatherMod.overlay;
  }

  // 5. 情绪微调
  if (overlayColor !== "transparent") {
    overlayColor = applyMood(overlayColor, moodSeed);
  }

  // 构造近似 WMO 码（仅用于图标选择）
  const weatherCode = effectToApproxCode(effect, intensity);

  return {
    weatherCode,
    weatherEffect: effect,
    intensity,
    timeOfDay,
    temperature: 22, // 手动模式默认室温
    isDay: timeOfDay === "day" || timeOfDay === "dawn" || timeOfDay === "dusk",
    cssFilter,
    overlayColor,
    moodSeed,
  };
}

/** 效果 + 强度 → 近似 WMO 码（仅用于图标映射） */
function effectToApproxCode(
  effect: AtmosphereEffect,
  intensity: AtmosphereIntensity
): number {
  const map: Record<string, number> = {
    "clear-light": 0,
    "rain-light": 61,
    "rain-medium": 63,
    "rain-heavy": 65,
    "snow-light": 71,
    "snow-medium": 73,
    "snow-heavy": 75,
    "fog-light": 45,
    "fog-medium": 45,
    "fog-heavy": 48,
    "thunderstorm-medium": 95,
    "thunderstorm-heavy": 96,
  };
  return map[`${effect}-${intensity}`] ?? 0;
}

/** localStorage 操作（客户端专用） */
export function getWeatherOverride(): WeatherOverride | null {
  try {
    const raw = localStorage.getItem("qttq_weather");
    if (!raw) return null;
    return JSON.parse(raw) as WeatherOverride;
  } catch {
    return null;
  }
}

export function setWeatherOverride(override: WeatherOverride): void {
  try {
    localStorage.setItem("qttq_weather", JSON.stringify(override));
  } catch {
    // localStorage 不可用
  }
}

/** sessionStorage key */
const MOOD_KEY = "qttq_mood";

/**
 * 获取或生成情绪种子。
 * 同一标签页内保持不变，关闭标签页后重新生成。
 */
export function getOrCreateMoodSeed(): number {
  try {
    const cached = sessionStorage.getItem(MOOD_KEY);
    if (cached !== null) {
      const parsed = parseFloat(cached);
      if (!isNaN(parsed)) return parsed;
    }
    const seed = generateMoodSeed();
    sessionStorage.setItem(MOOD_KEY, String(seed));
    return seed;
  } catch {
    // sessionStorage 不可用（如 SSR 或隐私模式）
    return generateMoodSeed();
  }
}
