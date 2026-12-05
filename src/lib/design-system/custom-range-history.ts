import { get, writable } from "svelte/store";

export interface CustomRange {
  from: string;
  /** Empty means the live current time. */
  to: string;
}

export const CUSTOM_RANGES_STORAGE_KEY = "corridora.time-ranges.custom";
export const customRangeHistory = writable<CustomRange[]>([]);

function normalizeRange(value: unknown): CustomRange | null {
  if (!value || typeof value !== "object") return null;
  const { from, to } = value as Partial<CustomRange>;
  if (typeof from !== "string" || typeof to !== "string") return null;
  const start = Date.parse(from),
    end = to ? Date.parse(to) : null;
  if (!Number.isFinite(start) || (end !== null && (!Number.isFinite(end) || start >= end)))
    return null;
  return {
    from: new Date(start).toISOString(),
    to: end === null ? "" : new Date(end).toISOString(),
  };
}

export function customRangeValue(range: CustomRange): string {
  return `saved:${range.from}|${range.to}`;
}

function uniqueRanges(values: unknown[]): CustomRange[] {
  const seen = new Set<string>();
  return values.flatMap((value) => {
    const range = normalizeRange(value);
    if (!range || seen.has(customRangeValue(range))) return [];
    seen.add(customRangeValue(range));
    return [range];
  });
}

function readSavedRanges(): CustomRange[] | null {
  try {
    const saved: unknown = JSON.parse(
      window.localStorage.getItem(CUSTOM_RANGES_STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(saved) ? uniqueRanges(saved) : [];
  } catch {
    return null;
  }
}

export function loadCustomRangeHistory(): void {
  const saved = readSavedRanges();
  if (saved !== null) customRangeHistory.set(saved);
}

export function rememberCustomRange(value: CustomRange): void {
  const range = normalizeRange(value);
  if (!range) return;
  const saved = uniqueRanges([range, ...get(customRangeHistory), ...(readSavedRanges() ?? [])]);
  customRangeHistory.set(saved);
  try {
    window.localStorage.setItem(CUSTOM_RANGES_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* Keep ranges available in this tab when browser storage is unavailable. */
  }
}
