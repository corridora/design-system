export type InlineContainer = Record<string, unknown> | unknown[];

export function isInlineContainer(value: unknown): value is InlineContainer {
  return value !== null && typeof value === 'object' && !(value instanceof Date);
}

/** Only decode structured JSON; strings such as "false" and "123" stay strings. */
export function resolveInlineValue(value: unknown): { value: unknown; encoded: boolean } {
  if (typeof value === 'string') {
    const text = value.trim();
    if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
      try {
        const parsed: unknown = JSON.parse(text);
        if (isInlineContainer(parsed)) return { value: parsed, encoded: true };
      } catch { /* Keep malformed JSON readable as its original string. */ }
    }
  }
  return { value, encoded: false };
}

export function inlineScalar(value: unknown): string {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? String(value) : value.toISOString();
  return String(value);
}
