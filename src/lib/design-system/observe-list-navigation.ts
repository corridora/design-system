import { navigationRangeParams, resolveRange } from "./context.js";

export const LOG_SELECTION_KEYS = [
  "log_key",
  "log_at",
  "log_trace",
  "log_span",
  "log_session",
] as const;
export const OBSERVE_SELECTION_KEYS = [
  "selected",
  "context_id",
  "at",
  "drawer",
  "log_drawer",
  ...LOG_SELECTION_KEYS,
] as const;
export type ObserveOperation = "scope" | "time" | "filter" | "sort" | "page" | "view";

/** Row identity is transient; exact-record filters and saved-query scope are
 * query context. All navigation controls use this distinction. */
export function updateObserveParams(
  current: URLSearchParams,
  operation: ObserveOperation,
  changes: Record<string, string | null | undefined>,
): URLSearchParams {
  let params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  for (const key of [...params.keys()]) if (key.startsWith('/')) params.delete(key);
  // Clearing a parent scope clears its dependent selection unless the user
  // explicitly selected a replacement service in the same pending scope.
  if (operation === 'scope' && 'project' in changes && !changes.project && !changes.service) params.delete('service');
  params = navigationRangeParams(params);
  if (params.toString() === current.toString() || operation === "view") return params;
  for (const key of OBSERVE_SELECTION_KEYS) params.delete(key);
  if (operation !== "page") {
    params.delete("offset");
    params.delete("page");
  }
  if (operation === "time" && params.has("trace_id")) params.set("trace_id_range", "1");
  if (operation === "filter" && "trace_id" in changes) params.delete("trace_id_range");
  return params;
}

export function resetObserveFilters(
  current: URLSearchParams,
  filters: readonly string[],
): URLSearchParams {
  return updateObserveParams(
    current,
    "filter",
    Object.fromEntries(filters.map((key) => [key, null])),
  );
}

export function observePageHref(
  pathname: string,
  current: URLSearchParams,
  offset: number,
  snapshotTo?: string | null,
  defaultRange = "1h",
): string {
  const params = updateObserveParams(current, "page", {
    offset: offset > 0 ? String(offset) : null,
  });
  if (!params.has("from")) params.set("from", defaultRange);
  if (snapshotTo && !resolveRange(params.get("from"), params.get("to"), defaultRange).presetId)
    params.set("to", snapshotTo);
  params.delete("offset");
  if (offset > 0) params.set("offset", String(offset));
  else params.delete("offset");
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}`;
}

export function metricSearchHref(
  pathname: string,
  current: URLSearchParams,
  search: string,
  offset = 0,
  snapshotTo?: string | null,
  defaultRange = "1h",
): string {
  const params = updateObserveParams(
    current,
    current.get("metric_search") === search.trim() ? "page" : "filter",
    {
      metric_search: search.trim(),
      offset: offset > 0 ? String(offset) : null,
    },
  );
  if (!params.has("from")) params.set("from", defaultRange);
  if (
    snapshotTo &&
    offset > 0 &&
    !resolveRange(params.get("from"), params.get("to"), defaultRange).presetId
  )
    params.set("to", snapshotTo);
  const normalized = search.trim();
  if (normalized) params.set("metric_search", normalized);
  else params.delete("metric_search");
  if (offset > 0) params.set("offset", String(offset));
  else params.delete("offset");
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}`;
}

export function nextComboboxIndex(
  current: number,
  count: number,
  direction: 1 | -1,
  wasOpen: boolean,
): number {
  if (count === 0) return -1;
  if (!wasOpen || current < 0 || current >= count) {
    return direction === 1 ? 0 : count - 1;
  }
  return (current + direction + count) % count;
}

interface LogIdentity {
  timestamp: unknown;
  trace_id?: unknown;
  span_id?: unknown;
  session_id?: unknown;
  service_name?: unknown;
  event_name?: unknown;
  body?: unknown;
  severity_number?: number;
  attributes?: Record<string, unknown>;
  resource_attributes?: Record<string, unknown>;
}

function stableValue(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function stableRecord(record: Record<string, unknown> | undefined): string {
  return Object.entries(record ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => {
      const normalized = stableValue(value);
      return `${key.length}:${key}${normalized.length}:${normalized}`;
    })
    .join("");
}

export function logSelectionKey(log: LogIdentity): string {
  const input = [
    stableValue(log.timestamp),
    stableValue(log.trace_id),
    stableValue(log.span_id),
    stableValue(log.session_id),
    stableValue(log.service_name),
    stableValue(log.event_name),
    stableValue(log.body),
    String(log.severity_number ?? ""),
    stableRecord(log.attributes),
    stableRecord(log.resource_attributes),
  ]
    .map((value) => `${value.length}:${value}`)
    .join("|");

  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= BigInt(input.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, "0");
}

export function setLogSelection(
  current: URLSearchParams,
  log: LogIdentity | null,
): URLSearchParams {
  const params = new URLSearchParams(current);
  for (const key of LOG_SELECTION_KEYS) params.delete(key);
  if (!log) return params;
  params.set("log_at", stableValue(log.timestamp));
  params.set("log_key", logSelectionKey(log));
  return params;
}

export function selectedLogFromParams<T extends LogIdentity>(
  logs: readonly T[],
  params: URLSearchParams,
): T | null {
  const timestamp = params.get("log_at");
  if (!timestamp) return null;
  const key = params.get("log_key");
  if (key) {
    return (
      logs.find(
        (log) => stableValue(log.timestamp) === timestamp && logSelectionKey(log) === key,
      ) ?? null
    );
  }

  // Compatibility for links created before collision-resistant keys.
  const traceId = params.get("log_trace") ?? "";
  const spanId = params.get("log_span") ?? "";
  const sessionId = params.get("log_session") ?? "";
  return (
    logs.find(
      (log) =>
        stableValue(log.timestamp) === timestamp &&
        stableValue(log.trace_id) === traceId &&
        stableValue(log.span_id) === spanId &&
        stableValue(log.session_id) === sessionId,
    ) ?? null
  );
}
