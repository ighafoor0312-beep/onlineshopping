import type { Weather } from "./outfits";

export interface Forecast {
  city: string;
  region?: string;
  maxC: number;
  minC: number;
  precipitation: number; // mm
  band: Weather;
  day: "today" | "tomorrow";
}

// Open-Meteo: free, keyless, forecast data from national weather services.
// Weather is never guessed by the stylist: if this fails, we say so.
export async function getForecast(city: string, day: "today" | "tomorrow"): Promise<Forecast | null> {
  const signal = AbortSignal.timeout(4000);
  try {
    const geo = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      { signal },
    ).then((r) => (r.ok ? r.json() : null));
    const place = geo?.results?.[0];
    if (!place) return null;
    const wx = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=2`,
      { signal },
    ).then((r) => (r.ok ? r.json() : null));
    const i = day === "today" ? 0 : 1;
    const maxC = wx?.daily?.temperature_2m_max?.[i];
    const minC = wx?.daily?.temperature_2m_min?.[i];
    if (typeof maxC !== "number" || typeof minC !== "number") return null;
    const feel = (maxC + minC) / 2;
    return {
      city: place.name,
      region: place.admin1,
      maxC: Math.round(maxC),
      minC: Math.round(minC),
      precipitation: wx.daily.precipitation_sum?.[i] ?? 0,
      band: feel < 8 ? "cold" : feel < 18 ? "mild" : "warm",
      day,
    };
  } catch {
    return null;
  }
}
