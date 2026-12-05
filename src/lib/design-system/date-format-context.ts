import { getContext, setContext } from "svelte";
import { formatCalendarDate, formatDateTime } from "./date-time.js";
import type { DateFormatPreferences } from "./date-time.js";

const DATE_FORMAT_CONTEXT = Symbol("date-format-preferences");
type PreferenceSource = () => DateFormatPreferences | null | undefined;

function dateFormatting(preferences: PreferenceSource) {
  return {
    fmtTime: (value: string | number | Date | null | undefined) => formatDateTime(value, preferences() ?? undefined),
    fmtDate: (value: string | null | undefined) => formatCalendarDate(value, preferences() ?? undefined),
    get timezone() { return preferences()?.timezone ?? "UTC"; },
    get dateFormat() { return preferences()?.date_format ?? "mm/DD/yyyy hh:MM:ss"; },
  };
}

/** Each layout owns its preference source, including during concurrent SSR. */
export function provideDateFormatting(preferences: PreferenceSource): void {
  setContext(DATE_FORMAT_CONTEXT, dateFormatting(preferences));
}

export function useDateFormatting(): ReturnType<typeof dateFormatting> {
  return getContext<ReturnType<typeof dateFormatting> | undefined>(DATE_FORMAT_CONTEXT) ?? dateFormatting(() => undefined);
}
