/**
 * GET /api/weather —— 天气数据代理
 *
 * 使用 wttr.in（国内可直连，无需 API Key），缓存 5 分钟。
 * Query: ?lat=<纬度>&lon=<经度>
 */

import { NextRequest, NextResponse } from "next/server";
import { readJSON, writeJSON } from "@/lib/storage";
import type { WeatherCache, WeatherData } from "@/types/environment";

/** 缓存有效期（毫秒） */
const CACHE_TTL = 5 * 60 * 1000; // 5 分钟

/* ================================================================
 * wttr.in 天气码 → WMO 近似码 映射
 * ================================================================ */

/** wttr.in 码 → 我们的效果系统需要的 WMO 近似码 */
function wttrToWmo(wttrCode: number): number {
  if (wttrCode === 113) return 0;                      // 晴
  if (wttrCode === 116) return 1;                      // 少云
  if (wttrCode === 119) return 2;                      // 多云
  if (wttrCode === 122) return 3;                      // 阴
  if (wttrCode === 143 || wttrCode === 248 || wttrCode === 260) return 45; // 雾/霾
  if (wttrCode === 176 || wttrCode === 293) return 61;  // 零星小雨
  if (wttrCode === 266 || wttrCode === 281) return 51;  // 毛毛雨
  if (wttrCode === 284 || wttrCode === 311 || wttrCode === 314) return 57; // 冻雨/大毛毛雨
  if (wttrCode === 296 || wttrCode === 299) return 61;  // 小雨
  if (wttrCode === 302 || wttrCode === 305) return 63;  // 中雨
  if (wttrCode === 308) return 65;                      // 大雨
  if (wttrCode === 353) return 80;                      // 小阵雨
  if (wttrCode === 356) return 81;                      // 中/大阵雨
  if (wttrCode === 359) return 82;                      // 暴阵雨
  if (wttrCode === 179 || wttrCode === 323 || wttrCode === 338 || wttrCode === 368) return 71; // 小雪
  if (wttrCode === 326) return 73;                      // 中雪
  if (wttrCode === 329 || wttrCode === 332 || wttrCode === 371) return 75; // 大雪
  if (wttrCode === 317 || wttrCode === 320 || wttrCode === 362 || wttrCode === 365) return 83; // 雨夹雪
  if (wttrCode === 182 || wttrCode === 185) return 56;  // 零星冻雨
  if (wttrCode === 200 || wttrCode === 386) return 95;  // 局部雷暴
  if (wttrCode === 389) return 96;                      // 雷暴+雨
  if (wttrCode === 392 || wttrCode === 395) return 96;  // 雷暴+雪
  if (wttrCode === 227 || wttrCode === 230) return 75;  // 暴风雪
  if (wttrCode === 350 || wttrCode === 374 || wttrCode === 377) return 79; // 冰粒
  return 0; // 未知 → 默认晴
}

/* ================================================================
 * 日出日落时间解析
 * ================================================================ */

/** "04:45 AM" / "07:43 PM" → "04:45" / "19:43" */
function parseWttrTime(timeStr: string): string {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "";
  let h = parseInt(match[1], 10);
  const m = match[2];
  const ampm = match[3].toUpperCase();
  if (ampm === "PM" && h < 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${m}`;
}

/** 判断当前是否白天 */
function computeIsDay(sunrise: string, sunset: string): boolean {
  if (!sunrise || !sunset) return true; // 无法判断时默认白天
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = sunrise.split(":").map(Number);
  const [eh, em] = sunset.split(":").map(Number);
  const riseMin = sh * 60 + sm;
  const setMin = eh * 60 + em;
  return curMin >= riseMin && curMin < setMin;
}

/* ================================================================
 * 主处理
 * ================================================================ */

export async function GET(request: NextRequest) {
  try {
    const latStr = request.nextUrl.searchParams.get("lat");
    const lonStr = request.nextUrl.searchParams.get("lon");

    if (!latStr || !lonStr) {
      return NextResponse.json({ error: "缺少 lat / lon 参数" }, { status: 400 });
    }

    const lat = Math.round(parseFloat(latStr) * 100) / 100;
    const lon = Math.round(parseFloat(lonStr) * 100) / 100;

    if (isNaN(lat) || isNaN(lon)) {
      return NextResponse.json({ error: "lat / lon 参数格式无效" }, { status: 400 });
    }

    // 检查缓存
    try {
      const cache = await readJSON<WeatherCache>("weather_cache.json");
      if (
        cache &&
        cache.lat === lat &&
        cache.lon === lon &&
        Date.now() - cache.timestamp < CACHE_TTL
      ) {
        return NextResponse.json(cache.data, { headers: { "X-Cache": "HIT" } });
      }
    } catch {
      // 缓存文件不存在，继续请求
    }

    // 请求 wttr.in
    const url = `https://wttr.in/${lat},${lon}?format=j1`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    let res: Response;
    try {
      res = await fetch(url, {
        headers: { "User-Agent": "curl/8.0" }, // wttr.in 偏好 curl UA
        signal: controller.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      console.error("[weather] 连接失败:", (fetchErr as Error).message);
      return NextResponse.json({ error: "天气服务暂时不可用" }, { status: 502 });
    }
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.error("[weather] 请求失败:", res.status);
      return NextResponse.json({ error: "天气服务暂时不可用" }, { status: 502 });
    }

    const raw = (await res.json()) as WttrResponse;

    // 安全取值
    const current = raw.current_condition?.[0];
    if (!current) {
      return NextResponse.json({ error: "天气数据格式异常" }, { status: 502 });
    }

    const astro = raw.weather?.[0]?.astronomy?.[0];
    const wttrCode = parseInt(current.weatherCode, 10) || 0;
    const sunrise = astro ? parseWttrTime(astro.sunrise) : "";
    const sunset = astro ? parseWttrTime(astro.sunset) : "";

    const weatherData: WeatherData = {
      temperature: parseFloat(current.temp_C) || 0,
      weatherCode: wttrToWmo(wttrCode),
      precipitation: parseFloat(current.precipMM) || 0,
      sunrise,
      sunset,
      isDay: computeIsDay(sunrise, sunset),
    };

    // 写入缓存
    try {
      await writeJSON("weather_cache.json", {
        timestamp: Date.now(),
        lat,
        lon,
        data: weatherData,
      } as unknown as Record<string, unknown> & WeatherCache);
    } catch {
      // 静默失败
    }

    return NextResponse.json(weatherData, { headers: { "X-Cache": "MISS" } });
  } catch (err) {
    console.error("[weather] 未知错误:", err);
    return NextResponse.json({ error: "获取天气数据失败" }, { status: 500 });
  }
}

/* ---- wttr.in 原始响应类型 ---- */

interface WttrResponse {
  current_condition?: Array<{
    temp_C: string;
    weatherCode: string;
    weatherDesc: Array<{ value: string }>;
    precipMM: string;
    humidity: string;
    windspeedKmph: string;
  }>;
  weather?: Array<{
    astronomy?: Array<{
      sunrise: string;
      sunset: string;
    }>;
  }>;
}
