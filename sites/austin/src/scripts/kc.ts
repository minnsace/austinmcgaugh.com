const rad = Math.PI / 180,
  lat = 39.0997 * rad,
  lon = -94.5786;
export const zone = "America/Chicago";
const local = new Intl.DateTimeFormat("en-US", {
  timeZone: zone,
  hour: "numeric",
  minute: "2-digit",
});
export const clock = (ms: number) => local.format(ms);
const bound = (n: number) => Math.max(0, Math.min(1, n));
// Apparent ecliptic longitude -> right ascension and declination.
// Azimuth clockwise from north, radians throughout. UTC drives the sky, Intl formats civil time.
export function sun(ms: number) {
  const d = ms / 86400000 - 10957.5;
  const mean = (280.46 + 0.9856474 * d) * rad,
    g = (357.528 + 0.9856003 * d) * rad;
  const lambda = mean + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const ob = (23.439 - 0.0000004 * d) * rad;
  const ra = Math.atan2(Math.cos(ob) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(ob) * Math.sin(lambda));
  const h = (280.46061837 + 360.98564736629 * d + lon) * rad - ra;
  const elevation = Math.asin(
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h),
  );
  const azimuth = Math.atan2(
    -Math.sin(h),
    Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h),
  );
  return {
    elevation,
    azimuth,
    twilight: Math.exp(-((elevation / 0.145) ** 2)),
  };
}
export function times(ms: number) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ms);
  const field = (key: string) => Number(day.find((x) => x.type === key)?.value);
  const noon = Date.UTC(field("year"), field("month") - 1, field("day"), 18);
  function crossing(angle: number, rise: boolean) {
    let a = rise ? noon - 43200000 : noon,
      b = rise ? noon : noon + 43200000;
    for (let i = 0; i < 20; i++) {
      const mid = (a + b) / 2;
      if (sun(mid).elevation < angle * rad === rise) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  }
  return {
    dawn: crossing(-6, true),
    rise: crossing(-0.833, true),
    morning: crossing(6, true),
    golden: crossing(6, false),
    set: crossing(-0.833, false),
    dusk: crossing(-6, false),
  };
}
export const states = [
  "clear",
  "partly cloudy",
  "overcast",
  "fog",
  "drizzle",
  "rain",
  "snow",
  "storm",
] as const;
export type State = (typeof states)[number];
export function bucket(s: string): State {
  if (/storm|thunder|tornado/i.test(s)) return "storm";
  if (/snow|flurr|sleet|ice pellet/i.test(s)) return "snow";
  if (/drizzle|light rain/i.test(s)) return "drizzle";
  if (/rain|shower/i.test(s)) return "rain";
  if (/fog|mist|haze|smoke/i.test(s)) return "fog";
  if (/overcast|mostly cloudy|^cloudy/i.test(s)) return "overcast";
  if (/partly|few clouds|scattered|mostly sunny|mostly clear/i.test(s))
    return "partly cloudy";
  return /clear|sunny|fair/i.test(s) ? "clear" : "partly cloudy";
}
export type Weather = {
  at: number;
  source: string;
  state: State;
  temp: number | null;
  cloud: number;
  wind: number;
  visibility: number;
  water: number;
  alerts: { text: string; expires: number }[];
};
export const neutral: Weather = {
  at: 0,
  source: "Sun only",
  state: "partly cloudy",
  temp: null,
  cloud: 0.36,
  wind: 0,
  visibility: 16000,
  water: 0,
  alerts: [],
};
export function lighting(ms: number, w: Weather) {
  const s = sun(ms),
    alt = s.elevation,
    day = bound((Math.sin(alt) + 0.11) * 3.9),
    direct = bound(Math.sin(alt) * 3.5) * (1 - w.cloud);
  return {
    ...s,
    day,
    direct,
    warm: s.twilight * (1 - w.cloud),
    ambient: 0.61 + day * (1.18 - 0.49 * w.cloud),
    lamp: 1 - 0.68 * day,
    exposure: 1.08 - 0.14 * day,
    wet:
      (
        { rain: 0.69, drizzle: 0.24, snow: 0.46, storm: 0.89 } as Partial<
          Record<State, number>
        >
      )[w.state] ?? 0,
    fog: Math.min(
      0.16,
      (w.state === "fog" ? 0.077 : 0.004 + w.cloud * 0.011) +
        7 / Math.max(80, w.visibility),
    ),
  };
}
const base = "https://api.weather.gov",
  point = "39.0997,-94.5786";
async function json(url: string, signal: AbortSignal) {
  const r = await fetch(url, {
    signal,
    headers: { Accept: "application/geo+json" },
  });
  if (!r.ok) throw new Error("NWS " + r.status);
  return r.json();
}
export async function nws(abort: AbortSignal): Promise<Weather> {
  const signal = AbortSignal.any([abort, AbortSignal.timeout(13500)]);
  const get = (s: string) => json(s, signal);
  const points = await get(base + "/points/" + point);
  const { forecastHourly, observationStations } = points.properties;
  const [periods, obs, alerts] = await Promise.all([
    get(forecastHourly)
      .then((r) => r.properties.periods)
      .catch(() => null),
    get(observationStations)
      .then((r) => get(r.features[0].id + "/observations/latest"))
      .then((r) => r.properties)
      .catch(() => null),
    get(base + "/alerts/active?point=" + point)
      .then((r) => r.features)
      .catch(() => null),
  ]);
  const now = Date.now();
  const period = periods?.find(
    (p: any) => Date.parse(p.startTime) <= now && Date.parse(p.endTime) > now,
  );
  const o =
    obs?.textDescription && Date.parse(obs.timestamp) > now - 5400000
      ? obs
      : null;
  if (!period && !o) throw Error("No current NWS data");
  const state = bucket(o?.textDescription || period.shortForecast);
  const layers = o?.cloudLayers
    ?.map(
      (l: any) =>
        (
          ({
            CLR: 0,
            SKC: 0,
            FEW: 0.18,
            SCT: 0.4,
            BKN: 0.74,
            OVC: 1,
          }) as Record<string, number>
        )[l.amount],
    )
    .filter(Number.isFinite);
  const cloud = layers?.length
    ? Math.max(...layers)
    : [0.06, 0.4, 0.94, 0.88, 0.8, 0.91, 0.96, 1][states.indexOf(state)];
  const temp = o?.temperature?.value,
    wind = o?.windSpeed;
  return {
    state,
    cloud,
    at: now,
    source: o ? "NWS observation" : "NWS hourly forecast",
    temp:
      temp != null
        ? Math.round(temp * 1.8 + 32)
        : (period?.temperature ?? null),
    wind:
      wind?.value != null
        ? wind.value * (wind.unitCode?.includes("km_h") ? 0.278 : 1)
        : Number.parseFloat(period?.windSpeed) * 0.447 || 0,
    water: (o?.precipitationLastHour?.value ?? 0) * 1000,
    visibility: o?.visibility?.value ?? 16000,
    alerts:
      alerts?.map(({ properties: p }: any) => ({
        text: [p.headline, p.description, p.instruction]
          .filter(Boolean)
          .join(" "),
        expires: Date.parse(p.expires),
      })) ?? [],
  };
}
