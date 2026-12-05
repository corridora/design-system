export type DateFormatPreferences = { date_format?: string; timezone?: string };

export type DateTimeInput = string | number | Date | null | undefined;

const DEFAULT_DATE_FORMAT = "mm/DD/yyyy hh:MM:ss";
const DATE_FORMATS = [
  DEFAULT_DATE_FORMAT,
  "mm/DD hh:MM:ss",
  "DD/mm hh:MM:ss",
  "DD/mm/yyyy hh:MM:ss",
] as const;
type DateFormat = typeof DATE_FORMATS[number];

function dateFormat(preferences?: DateFormatPreferences): DateFormat {
  const value = preferences?.date_format;
  return DATE_FORMATS.find((format) => format === value) ?? DEFAULT_DATE_FORMAT;
}

function calendarDateValid(year: number, month: number, day: number): boolean {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]!;
}

/** Parse API/SQL timestamps deterministically; a missing timezone means UTC. */
export function parseDateTime(value: string): Date | null {
  const match = value.trim().match(
    /^(\d{4})-(\d{2})-(\d{2})(?:(?:T|\s+)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(?:\s*(Z|UTC|[+-]\d{2}(?::?\d{2})?))?)?$/i,
  );
  if (!match) return null;
  const [, year, month, day, hour = "00", minute = "00", second = "00", fraction, offset = "Z"] = match;
  if (!calendarDateValid(Number(year), Number(month), Number(day)) || Number(hour) > 23
    || Number(minute) > 59 || Number(second) > 59) return null;
  let zone = offset.toUpperCase();
  if (zone === "UTC") zone = "Z";
  if (zone !== "Z") {
    const compact = zone.replace(":", "");
    if (Number(compact.slice(1, 3)) > 23 || Number(compact.slice(3) || "0") > 59) return null;
    zone = `${compact.slice(0, 3)}:${compact.slice(3) || "00"}`;
  }
  // Date has millisecond precision. Truncate finer precision rather than rounding into the next second.
  const milliseconds = fraction ? `.${fraction.slice(0, 3).padEnd(3, "0")}` : "";
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}${milliseconds}${zone}`);
  return Number.isFinite(date.getTime()) ? date : null;
}

function datePart(year: string, month: string, day: string, format: DateFormat): string {
  const date = format.startsWith("DD/") ? `${day}/${month}` : `${month}/${day}`;
  return format.includes("/yyyy") ? `${date}/${year.padStart(4, "0")}` : date;
}

const FORMATTER_OPTIONS = Object.freeze({
  calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit",
} satisfies Intl.DateTimeFormatOptions);
const UTC_FORMATTER = new Intl.DateTimeFormat("en-US", { ...FORMATTER_OPTIONS, timeZone: "UTC" });
const MAX_FORMATTERS = 64;
// Cache immutable formatters by zone, never account preferences or formatted values.
const formatterCache = new Map<string, Intl.DateTimeFormat>([["utc", UTC_FORMATTER]]);

function formatter(preferences?: DateFormatPreferences): Intl.DateTimeFormat {
  const timezone = typeof preferences?.timezone === "string" ? preferences.timezone.trim() : "UTC";
  if (!timezone || timezone.length > 256 || !/^[A-Za-z][A-Za-z0-9._+-]*(?:\/[A-Za-z0-9._+-]+)*$/.test(timezone))
    return UTC_FORMATTER;
  const key = timezone.toLowerCase();
  const cached = formatterCache.get(key);
  if (cached) {
    formatterCache.delete(key);
    formatterCache.set(key, cached);
    return cached;
  }
  let next: Intl.DateTimeFormat;
  try {
    next = new Intl.DateTimeFormat("en-US", { ...FORMATTER_OPTIONS, timeZone: timezone });
  } catch {
    return UTC_FORMATTER;
  }
  if (formatterCache.size >= MAX_FORMATTERS) {
    for (const oldest of formatterCache.keys()) {
      if (oldest === "utc") continue;
      formatterCache.delete(oldest);
      break;
    }
  }
  formatterCache.set(key, next);
  return next;
}

/** Display an instant using explicit account preferences; no host locale or timezone is inherited. */
export function formatDateTime(input: DateTimeInput, preferences?: DateFormatPreferences): string {
  if (input == null || (typeof input === "string" && !input.trim())) return "—";
  const date = typeof input === "string" ? parseDateTime(input)
    : input instanceof Date ? input : new Date(input);
  if (!date || !Number.isFinite(date.getTime())) return typeof input === "string" ? input : "—";
  const parts = Object.fromEntries(formatter(preferences).formatToParts(date)
    .filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  return `${datePart(parts.year!, parts.month!, parts.day!, dateFormat(preferences))} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** Format a calendar date as a date, without inventing an instant or shifting its day. */
export function formatCalendarDate(input: string | null | undefined, preferences?: DateFormatPreferences): string {
  if (input == null || !input.trim()) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  if (!match) return input;
  const [, year, month, day] = match;
  if (!calendarDateValid(Number(year), Number(month), Number(day))) return input;
  return datePart(year!, month!, day!, dateFormat(preferences));
}
