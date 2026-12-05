// Context-bar time range model. Ranges are stored in the URL as `from`/`to`
// (ISO or relative preset ids like `1h`). These helpers resolve presets to
// concrete ISO bounds for API calls while keeping the URL shareable.

export interface RangePreset {
  id: string;
  label: string;
  ms: number;
}

export const RANGE_PRESETS: RangePreset[] = [
  { id: "5m", label: "Last 5 minutes", ms: 5 * 60 * 1000 },
  { id: "30m", label: "Last 30 minutes", ms: 30 * 60 * 1000 },
  { id: "15m", label: "Last 15 min", ms: 15 * 60 * 1000 },
  { id: "1h", label: "Last 1 hour", ms: 60 * 60 * 1000 },
  { id: "3h", label: "Last 3 hours", ms: 3 * 60 * 60 * 1000 },
  { id: "6h", label: "Last 6 hours", ms: 6 * 60 * 60 * 1000 },
  { id: "12h", label: "Last 12 hours", ms: 12 * 60 * 60 * 1000 },
  { id: "24h", label: "Last 24 hours", ms: 24 * 60 * 60 * 1000 },
  { id: "3d", label: "Last 3 days", ms: 3 * 24 * 60 * 60 * 1000 },
  { id: "7d", label: "Last 7 days", ms: 7 * 24 * 60 * 60 * 1000 },
  { id: "30d", label: "Last 30 days", ms: 30 * 24 * 60 * 60 * 1000 },
  { id: "all", label: "All", ms: Infinity },
];

const DEFAULT_PRESET = "1h";

export function defaultRangePresetForPath(
  _pathname: string,
  preferredPreset?: string | null,
): string {
  if (preferredPreset && RANGE_PRESETS.some((preset) => preset.id === preferredPreset)) {
    return preferredPreset;
  }
  return '24h';
}

export interface ResolvedRange {
  /** Original URL values (preset ids or ISO), preserved for sharing. */
  fromParam: string;
  toParam: string;
  /** Concrete ISO bounds for API requests. */
  from: string;
  to: string;
  presetId: string | null;
}

export function resolveRange(
  fromParam: string | null,
  toParam: string | null,
  fallbackPreset = DEFAULT_PRESET,
  now = Date.now(),
): ResolvedRange {
  const presetId =
    (!fromParam && !toParam) || fromParam === "default"
      ? fallbackPreset
      : presetFromParam(fromParam);

  let fromMs: number;
  let toMs: number;

  if (presetId) {
    const preset =
      RANGE_PRESETS.find((p) => p.id === presetId) ??
      RANGE_PRESETS.find((p) => p.id === DEFAULT_PRESET)!;
    // Anchor presets to the latest whole minute so histogram buckets stay aligned,
    // including older URLs with a pinned end. Custom ranges retain exact bounds.
    toMs = Math.floor(now / 60_000) * 60_000;
    fromMs = preset.id === "all" ? 0 : toMs - preset.ms;
  } else {
    toMs = toParam ? Date.parse(toParam) : now;
    fromMs = fromParam ? Date.parse(fromParam) : now - 60 * 60 * 1000;
  }

  if (!Number.isFinite(fromMs)) fromMs = now - 60 * 60 * 1000;
  if (!Number.isFinite(toMs)) toMs = now;

  return {
    fromParam: fromParam ?? fallbackPreset,
    toParam: presetId ? "" : (toParam ?? ""),
    from: new Date(fromMs).toISOString(),
    to: new Date(toMs).toISOString(),
    presetId: presetId ?? null,
  };
}

function presetFromParam(fromParam: string | null): string | null {
  if (!fromParam) return null;
  const direct = RANGE_PRESETS.find((p) => p.id === fromParam);
  if (direct) return direct.id;
  return null;
}

/** Keep presets relative in navigation, optionally making the page default explicit. */
export function navigationRangeParams(
  searchParams: URLSearchParams,
  fallbackPreset?: string,
): URLSearchParams {
  const params = new URLSearchParams(searchParams);
  const from = params.get("from");
  if (fallbackPreset && (from === "default" || (!from && !params.get("to")))) {
    params.set("from", fallbackPreset);
  }
  if (params.get("from") === "default" || presetFromParam(params.get("from"))) {
    params.delete("to");
  }
  return params;
}

/** Builds a query string for the observe API calls from a resolved range. */
export function rangeApiQuery(range: ResolvedRange): string {
  return `from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`;
}

/** Preserve an explicit time override while moving between operator surfaces. */
export function timeScopedHref(pathname: string, searchParams: URLSearchParams): string {
  const params = new URLSearchParams();
  const scope = navigationRangeParams(searchParams);
  for (const key of ["from", "to"] as const) {
    const value = scope.get(key);
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** RUM dimensions plus the shared Organization → Project → Service scope. */
export interface RumScope {
  route: string;
  browser: string;
  device: string;
  project: string;
  service: string;
}

export const RUM_DEVICE_OPTIONS = [
  { id: "", label: "All devices" },
  { id: "desktop", label: "Desktop" },
  { id: "mobile", label: "Mobile" },
  { id: "tablet", label: "Tablet" },
] as const;

export function parseRumScope(searchParams: URLSearchParams): RumScope {
  return {
    route: searchParams.get("route")?.trim() ?? "",
    browser: searchParams.get("browser")?.trim() ?? "",
    device: searchParams.get("device")?.trim() ?? "",
    project: searchParams.get("project")?.trim().toLowerCase() ?? "",
    service: searchParams.get("service")?.trim() ?? "",
  };
}

/** Appends route/browser/device to an existing API query string. */
export function appendRumScopeQuery(baseQuery: string, scope: RumScope): string {
  const params = new URLSearchParams(baseQuery.startsWith("?") ? baseQuery.slice(1) : baseQuery);
  if (scope.route) params.set("route", scope.route);
  else params.delete("route");
  if (scope.browser) params.set("browser", scope.browser);
  else params.delete("browser");
  if (scope.device) params.set("device", scope.device);
  else params.delete("device");
  if (scope.project) params.set("project", scope.project);
  else params.delete("project");
  if (scope.service) params.set("service", scope.service);
  else params.delete("service");
  return params.toString();
}

/** Returns only time, shared project/service, and RUM dimensions from a query. */
export function rumScopeQuery(
  searchParams: URLSearchParams,
  extras: Record<string, string | null | undefined> = {},
): string {
  const params = new URLSearchParams();
  for (const key of [
    "from",
    "to",
    "project",
    "service",
    "route",
    "browser",
    "device",
    "aggregation",
  ] as const) {
    const v = searchParams.get(key);
    if (v) params.set(key, v);
  }
  for (const [key, value] of Object.entries(extras)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return navigationRangeParams(params).toString();
}

/** Preserves time + RUM scope when linking between `/rum/*` pages. */
export function rumScopedHref(
  pathname: string,
  searchParams: URLSearchParams,
  extras: Record<string, string | null | undefined> = {},
): string {
  const q = rumScopeQuery(searchParams, extras);
  return q ? `${pathname}?${q}` : pathname;
}
