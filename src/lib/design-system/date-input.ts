export interface DateInputOptions {
  timezone: string;
  dateFormat: string;
  original?: string | null;
  /** A calendar-selected year, required when the display format omits it. */
  year?: number;
}

interface DateParts { year: number; month: number; day: number; hour: number; minute: number; second: number; }
export class DateInputError extends Error {}

function calendarMilliseconds(parts: DateParts): number {
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCHours(parts.hour, parts.minute, parts.second, 0);
  if (parts.year < 1 || parts.year > 9999 || date.getUTCFullYear() !== parts.year ||
    date.getUTCMonth() !== parts.month - 1 || date.getUTCDate() !== parts.day ||
    date.getUTCHours() !== parts.hour || date.getUTCMinutes() !== parts.minute || date.getUTCSeconds() !== parts.second)
    throw new DateInputError("Choose a valid calendar date and a 24-hour time.");
  return date.getTime();
}

const isoPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/;
export function isAbsoluteDateInput(value: string): boolean;
export function isAbsoluteDateInput(value: string | null | undefined): value is string;
export function isAbsoluteDateInput(value: string | null | undefined): boolean {
  if (!value) return false;
  const match = isoPattern.exec(value);
  if (!match) return false;
  try {
    calendarMilliseconds({ year: +match[1], month: +match[2], day: +match[3], hour: +match[4], minute: +match[5], second: +match[6] });
    return Number.isFinite(Date.parse(value)) && (!match[9] || +match[10] <= 23 && +match[11] <= 59);
  } catch { return false; }
}

export function compareDateInputInstants(left: string, right: string): number {
  const nanos = (value: string) => {
    if (!isAbsoluteDateInput(value)) throw new DateInputError("Choose a valid date and time.");
    const fraction = (isoPattern.exec(value)?.[7] ?? "").padEnd(9, "0");
    return BigInt(Date.parse(value)) * 1_000_000n + BigInt(fraction.slice(3));
  };
  const difference = nanos(left) - nanos(right);
  return difference === 0n ? 0 : difference < 0n ? -1 : 1;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function zonedParts(value: string | number, timezone: string): DateParts {
  let formatter = formatters.get(timezone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat("en-CA-u-ca-gregory-nu-latn", {
        timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
      });
    } catch { throw new DateInputError("Choose a supported time zone."); }
    formatters.set(timezone, formatter);
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new DateInputError("Choose a valid date and time.");
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return { year: +parts.year, month: +parts.month, day: +parts.day, hour: +parts.hour, minute: +parts.minute, second: +parts.second };
}

const pad = (value: number) => String(value).padStart(2, "0");
function formatParts(parts: DateParts, dateFormat: string): string {
  const dayFirst = dateFormat.startsWith("DD/");
  const date = dayFirst ? `${pad(parts.day)}/${pad(parts.month)}` : `${pad(parts.month)}/${pad(parts.day)}`;
  return `${date}${dateFormat.includes("yyyy") ? `/${String(parts.year).padStart(4, "0")}` : ""} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
}

export function formatDateInput(value: string | null, timezone: string, dateFormat: string): string {
  if (!value || !isAbsoluteDateInput(value)) return "";
  return formatParts(zonedParts(value, timezone), dateFormat);
}

export function dateInputYear(value: string, timezone: string): number {
  return zonedParts(value, timezone).year;
}

function inputParts(value: string, options: DateInputOptions): DateParts {
  const isoDay = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoDay) {
    const parts = { year: +isoDay[1], month: +isoDay[2], day: +isoDay[3], hour: 0, minute: 0, second: 0 };
    calendarMilliseconds(parts);
    return parts;
  }
  const withYear = options.dateFormat.includes("yyyy");
  const match = (withYear
    ? /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
    : /^(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/).exec(value);
  if (!match) throw new DateInputError(`Use ${options.dateFormat}, a date alone, or an ISO timestamp with an explicit offset.`);
  const year = withYear ? +match[3] : options.year ?? (isAbsoluteDateInput(options.original) ? dateInputYear(options.original, options.timezone) : NaN);
  if (!Number.isInteger(year)) throw new DateInputError("Choose a calendar year for this date.");
  const dayFirst = options.dateFormat.startsWith("DD/");
  const timeIndex = withYear ? 4 : 3;
  const parts = {
    year, month: +(dayFirst ? match[2] : match[1]), day: +(dayFirst ? match[1] : match[2]),
    hour: +(match[timeIndex] ?? 0), minute: +(match[timeIndex + 1] ?? 0), second: +(match[timeIndex + 2] ?? 0),
  };
  calendarMilliseconds(parts);
  return parts;
}

/** Convert wall time through explicit IANA offsets; gaps and new ambiguities never guess an instant. */
function resolveZonedParts(parts: DateParts, timezone: string): string {
  const wall = calendarMilliseconds(parts);
  const offsets = new Set<number>();
  for (let hours = -48; hours <= 48; hours += 6) {
    const sample = wall + hours * 3_600_000;
    offsets.add(calendarMilliseconds(zonedParts(sample, timezone)) - sample);
  }
  const candidates = [...offsets].map((offset) => wall - offset).filter((instant) => {
    const actual = zonedParts(instant, timezone);
    return Object.keys(parts).every((key) => actual[key as keyof DateParts] === parts[key as keyof DateParts]);
  });
  if (!candidates.length) throw new DateInputError(`This time does not exist in ${timezone} because the clocks change. Choose another time.`);
  if (candidates.length > 1) throw new DateInputError(`This time occurs twice in ${timezone}. Enter an ISO timestamp with an explicit offset to choose one.`);
  return new Date(candidates[0]).toISOString();
}

export function parseDateInput(value: string, options: DateInputOptions): string {
  value = value.trim();
  if (isAbsoluteDateInput(value)) return value;
  if (isAbsoluteDateInput(options.original) && value === formatDateInput(options.original, options.timezone, options.dateFormat) &&
    (options.dateFormat.includes("yyyy") || options.year === undefined || options.year === dateInputYear(options.original, options.timezone))) return options.original;
  return resolveZonedParts(inputParts(value, options), options.timezone);
}

function calendarDay(parts: DateParts): string {
  return `${String(parts.year).padStart(4, "0")}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function calendarDateInput(value: string, options: DateInputOptions): string {
  try {
    return calendarDay(isAbsoluteDateInput(value) ? zonedParts(value, options.timezone) : inputParts(value.trim(), options));
  } catch {
    return isAbsoluteDateInput(options.original) ? calendarDay(zonedParts(options.original, options.timezone)) : "";
  }
}

/** Keep a native calendar's YYYY-MM-DD as a calendar date; never parse it in the browser's zone. */
export function replaceDateInputDay(value: string, day: string, options: DateInputOptions): { value: string; year: number } {
  const selected = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!selected) throw new DateInputError("Choose a valid calendar date.");
  let parts: DateParts;
  try { parts = isAbsoluteDateInput(value) ? zonedParts(value, options.timezone) : inputParts(value.trim(), options); }
  catch { parts = zonedParts(options.original ?? new Date().toISOString(), options.timezone); }
  parts = { ...parts, year: +selected[1], month: +selected[2], day: +selected[3] };
  calendarMilliseconds(parts);
  return { value: formatParts(parts, options.dateFormat), year: parts.year };
}
