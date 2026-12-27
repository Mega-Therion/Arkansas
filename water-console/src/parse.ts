export type Station = {
  siteId: string;
  name: string;
  lat: number | null;
  lon: number | null;
  valueCfs: number | null;
  unit: string;
  observedAt: string | null;
  qualifiers: string[];
  tz: string;
  countyCd: string | null;
  hucCd: string | null;
};

type UsgsProperty = { name?: string; value?: string };
type UsgsValue = { value?: string; dateTime?: string; qualifiers?: string[] };
type UsgsSeries = {
  sourceInfo?: {
    siteName?: string;
    siteCode?: Array<{ value?: string }>;
    geoLocation?: {
      geogLocation?: { latitude?: number; longitude?: number };
    };
    siteProperty?: UsgsProperty[];
    timeZoneInfo?: { defaultTimeZone?: { zoneAbbreviation?: string } };
  };
  variable?: { unit?: { unitCode?: string } };
  values?: Array<{ value?: UsgsValue[] }>;
};

export type IvPayload = { value?: { timeSeries?: UsgsSeries[] } };

const SENTINEL = -999999;

export function numericOrMissing(raw: string | undefined): number | null {
  if (raw == null || raw.trim() === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= SENTINEL) return null;
  return n;
}

function prop(props: UsgsProperty[] | undefined, name: string): string | null {
  return props?.find((p) => p.name === name)?.value ?? null;
}

export function parseInventory(payload: IvPayload): Station[] {
  const list = payload.value?.timeSeries ?? [];
  const rows: Station[] = [];
  for (const series of list) {
    const siteId = series.sourceInfo?.siteCode?.[0]?.value;
    if (!siteId) continue;
    const latest = series.values?.[0]?.value?.at(-1);
    const geo = series.sourceInfo?.geoLocation?.geogLocation;
    const lat = typeof geo?.latitude === "number" ? geo.latitude : null;
    const lon = typeof geo?.longitude === "number" ? geo.longitude : null;
    rows.push({
      siteId,
      name: series.sourceInfo?.siteName ?? siteId,
      lat,
      lon,
      valueCfs: numericOrMissing(latest?.value),
      unit: series.variable?.unit?.unitCode ?? "ft3/s",
      observedAt: latest?.dateTime ?? null,
      qualifiers: latest?.qualifiers ?? [],
      tz:
        series.sourceInfo?.timeZoneInfo?.defaultTimeZone?.zoneAbbreviation ??
        "local",
      countyCd: prop(series.sourceInfo?.siteProperty, "countyCd"),
      hucCd: prop(series.sourceInfo?.siteProperty, "hucCd"),
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export function siteFromHash(hash: string): string | null {
  const query = hash.startsWith("#") ? hash.slice(1) : hash;
  const id = new URLSearchParams(query).get("site");
  return id && /^[0-9]{8,15}$/.test(id) ? id : null;
}

export function filterStations(
  rows: Station[],
  query: string,
  county: string,
  huc: string,
): Station[] {
  const q = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (county && row.countyCd !== county) return false;
    if (huc && !(row.hucCd ?? "").startsWith(huc)) return false;
    if (!q) return true;
    return row.name.toLowerCase().includes(q) || row.siteId.includes(q);
  });
}

export function hasCoordinates(row: Station): boolean {
  return row.lat != null && row.lon != null;
}

export type HistoryPoint = { t: string; valueCfs: number | null };

export function parseHistory(payload: IvPayload): HistoryPoint[] {
  const values = payload.value?.timeSeries?.[0]?.values?.[0]?.value ?? [];
  return values.map((point) => ({
    t: point.dateTime ?? "",
    valueCfs: numericOrMissing(point.value),
  }));
}

export type DayMean = { day: string; meanCfs: number; n: number };

export function dailyMeans(points: HistoryPoint[]): DayMean[] {
  const buckets = new Map<string, number[]>();
  for (const point of points) {
    if (point.valueCfs == null || point.t.length < 10) continue;
    const day = point.t.slice(0, 10);
    const list = buckets.get(day) ?? [];
    list.push(point.valueCfs);
    buckets.set(day, list);
  }
  return [...buckets.entries()].map(([day, values]) => ({
    day,
    meanCfs: values.reduce((sum, n) => sum + n, 0) / values.length,
    n: values.length,
  }));
}

export function storyFromHistory(
  points: HistoryPoint[],
): { high: DayMean; low: DayMean; mid: DayMean } | null {
  const days = dailyMeans(points);
  if (days.length < 3) return null;
  const sorted = [...days].sort((a, b) => a.meanCfs - b.meanCfs);
  const mid = sorted[Math.floor(sorted.length / 2)];
  return { low: sorted[0], high: sorted[sorted.length - 1], mid };
}

export function freshestStation(rows: Station[]): Station | null {
  let best: Station | null = null;
  let bestMs = -Infinity;
  for (const row of rows) {
    if (!row.observedAt || row.valueCfs == null) continue;
    const ms = Date.parse(row.observedAt);
    if (Number.isNaN(ms)) continue;
    if (ms > bestMs) {
      bestMs = ms;
      best = row;
    }
  }
  return best;
}

const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000; // 2 hours

export function formatRelativeAge(
  iso: string | null | undefined,
  nowMs: number = Date.now(),
): { label: string; isStale: boolean } {
  if (!iso) return { label: "time not provided", isStale: false };
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return { label: "time not provided", isStale: false };
  const diffMs = Math.max(0, nowMs - ms);
  const mins = Math.floor(diffMs / 60_000);
  const isStale = diffMs > STALE_THRESHOLD_MS;
  if (mins < 1) return { label: "just now", isStale: false };
  if (mins < 60) return { label: `${mins} min ago`, isStale };
  const hours = Math.floor(mins / 60);
  if (hours < 48) return { label: `${hours} hr ago`, isStale };
  const days = Math.floor(hours / 24);
  return { label: `${days} days ago`, isStale: true };
}

export function escapeCsvField(
  value: string | number | null | undefined,
): string {
  if (value == null) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
