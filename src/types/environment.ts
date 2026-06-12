/**
 * environment.ts —— 环境感知系统类型定义
 *
 * 天气效果、时间感知、氛围状态的核心类型。
 */

/** 天气效果类型 */
export type AtmosphereEffect = "clear" | "rain" | "snow" | "fog" | "thunderstorm";

/** 效果强度 */
export type AtmosphereIntensity = "light" | "medium" | "heavy";

/** 一天中的时段 */
export type TimeOfDay = "night" | "dawn" | "day" | "dusk" | "evening";

/** 天气模式 */
export type WeatherMode = "sync" | "manual";

/** 手动天气覆盖（存储在 localStorage） */
export interface WeatherOverride {
  /** 模式：同步 API 还是手动选择 */
  mode: WeatherMode;
  /** 手动选择的天气效果 */
  effect: AtmosphereEffect;
  /** 手动选择的强度 */
  intensity: AtmosphereIntensity;
  /** 手动选择的时段（undefined = 跟随系统时间） */
  timeOfDay?: TimeOfDay;
}

/** Open-Meteo API 返回的精简天气数据 */
export interface WeatherData {
  /** 当前温度（摄氏度） */
  temperature: number;
  /** WMO 天气码（0-99） */
  weatherCode: number;
  /** 当前小时降水量（mm） */
  precipitation: number;
  /** 日出时间 "HH:MM" */
  sunrise: string;
  /** 日落时间 "HH:MM" */
  sunset: string;
  /** 是否白天（来自 API 的 is_day 字段） */
  isDay: boolean;
}

/** 计算后的完整氛围状态 */
export interface Atmosphere {
  /** WMO 天气码（原始值） */
  weatherCode: number;
  /** 映射后的效果类型 */
  weatherEffect: AtmosphereEffect;
  /** 效果强度 */
  intensity: AtmosphereIntensity;
  /** 当前时段 */
  timeOfDay: TimeOfDay;
  /** 当前温度 */
  temperature: number;
  /** 是否白天 */
  isDay: boolean;
  /** 应用于 backdrop-filter 的 CSS 滤镜字符串 */
  cssFilter: string;
  /** 应用于色彩叠加层的背景色（含透明度） */
  overlayColor: string;
  /** 情绪种子（0-1），每次会话随机 */
  moodSeed: number;
}

/** localStorage 位置缓存结构 */
export interface LocationCache {
  lat: number;
  lon: number;
  ts: number; // 存储时间戳
}

/** 服务端天气缓存结构 */
export interface WeatherCache {
  timestamp: number;
  lat: number;
  lon: number;
  data: WeatherData;
}
