/**
 * useEnvironment.ts —— 环境感知客户端 Hook
 *
 * 职责：
 * 1. 管理情绪种子（sessionStorage）
 * 2. 获取/缓存地理位置（localStorage，1 小时 TTL）
 * 3. 定时拉取天气数据（5 分钟间隔）
 * 4. 计算氛围状态（调用纯函数）
 * 5. 支持手动天气覆盖（localStorage）
 *
 * 返回 { atmosphere, loading, error, refresh }。
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Atmosphere, WeatherData, LocationCache } from "@/types/environment";
import {
  deriveAtmosphere,
  computeTimeOfDay,
  getOrCreateMoodSeed,
  deriveTimeOnlyAtmosphere,
  buildCustomAtmosphere,
  getWeatherOverride,
} from "@/lib/weather";

/** 默认位置（北京）—— 定位失败时的回退 */
const DEFAULT_LAT = 39.9;
const DEFAULT_LON = 116.4;

/** 位置缓存有效期（毫秒） */
const LOCATION_TTL = 60 * 60 * 1000; // 1 小时

/** 天气刷新间隔（毫秒） */
const WEATHER_INTERVAL = 5 * 60 * 1000; // 5 分钟

const LOCATION_KEY = "qttq_location";

export interface EnvironmentState {
  atmosphere: Atmosphere | null;
  loading: boolean;
  error: string | null;
  /** 手动刷新（设置面板调用） */
  refresh: () => void;
}

export function useEnvironment(): EnvironmentState {
  const [atmosphere, setAtmosphere] = useState<Atmosphere | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 情绪种子（整个会话不变）
  const moodSeedRef = useRef<number>(0);
  // 坐标
  const coordsRef = useRef<{ lat: number; lon: number }>({
    lat: DEFAULT_LAT,
    lon: DEFAULT_LON,
  });
  // 定时器
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 是否已初始化
  const initializedRef = useRef(false);

  // API 模式：拉取真实天气数据
  const fetchAndCompute = useCallback(
    async (lat: number, lon: number, moodSeed: number) => {
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const weatherData: WeatherData = (await res.json()) as WeatherData;
        const timeOfDay = computeTimeOfDay(
          Date.now(),
          weatherData.sunrise,
          weatherData.sunset
        );
        const atm = deriveAtmosphere(weatherData, timeOfDay, moodSeed);
        setAtmosphere(atm);
        setError(null);
      } catch {
        // 网络不可达是预期情况，使用 info 级别避免控制台红色报错
        console.info("[useEnvironment] 天气 API 不可用，回退到纯时间模式");
        const timeAtm = deriveTimeOnlyAtmosphere(moodSeed);
        setAtmosphere(timeAtm);
        setError("天气API不可用，仅显示时间色彩");
      }
    },
    []
  );

  // 检查手动覆盖 → 手动模式用自定义，同步模式走 API
  const computeAtmosphere = useCallback(
    (moodSeed: number) => {
      const override = getWeatherOverride();
      if (override && override.mode === "manual") {
        const atm = buildCustomAtmosphere(override, moodSeed);
        setAtmosphere(atm);
        setError(null);
        return;
      }
      // 同步模式
      const { lat, lon } = coordsRef.current;
      fetchAndCompute(lat, lon, moodSeed);
    },
    [fetchAndCompute]
  );

  // 公开 refresh 供面板调用
  const refresh = useCallback(() => {
    computeAtmosphere(moodSeedRef.current);
  }, [computeAtmosphere]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    // 1. 情绪种子
    const moodSeed = getOrCreateMoodSeed();
    moodSeedRef.current = moodSeed;

    // 2. 获取位置
    const getCoordsAndFetch = async () => {
      let lat = DEFAULT_LAT;
      let lon = DEFAULT_LON;

      // 尝试 localStorage 缓存
      try {
        const cachedStr = localStorage.getItem(LOCATION_KEY);
        if (cachedStr) {
          const cached = JSON.parse(cachedStr) as LocationCache;
          if (
            cached.lat != null &&
            cached.lon != null &&
            Date.now() - cached.ts < LOCATION_TTL
          ) {
            lat = cached.lat;
            lon = cached.lon;
          }
        }
      } catch {
        // 缓存读取失败，使用默认值
      }

      // 请求浏览器定位
      if (lat === DEFAULT_LAT && lon === DEFAULT_LON && "geolocation" in navigator) {
        try {
          const position = await new Promise<GeolocationPosition>(
            (resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false,
                timeout: 5000,
                maximumAge: LOCATION_TTL,
              });
            }
          );
          lat = position.coords.latitude;
          lon = position.coords.longitude;

          // 缓存位置
          try {
            const cache: LocationCache = {
              lat: Math.round(lat * 100) / 100,
              lon: Math.round(lon * 100) / 100,
              ts: Date.now(),
            };
            localStorage.setItem(LOCATION_KEY, JSON.stringify(cache));
          } catch {
            // localStorage 不可用
          }
        } catch {
          // 定位被拒，使用默认坐标
        }
      }

      coordsRef.current = { lat, lon };
      computeAtmosphere(moodSeed);
      setLoading(false);
    };

    getCoordsAndFetch();

    // 3. 定时刷新
    intervalRef.current = setInterval(() => {
      computeAtmosphere(moodSeedRef.current);
    }, WEATHER_INTERVAL);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [computeAtmosphere]);

  return { atmosphere, loading, error, refresh };
}
