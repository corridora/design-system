import type { Span } from './types';

/** Span IDs are unique within a trace, rather than across all traces. */
export const traceSpanKey = (span: Pick<Span, 'id' | 'traceId'>) =>
  JSON.stringify([span.traceId ?? '', span.id]);

const validTiming = (span: Span) => Number.isFinite(span.start) &&
  Number.isFinite(span.duration) && span.duration >= 0 &&
  Number.isFinite(span.start + span.duration);

/** Keep hierarchy and the time domain stable when only matching spans are shown. */
export function traceWaterfallLayout(spans: readonly Span[], referenceSpans: readonly Span[] = spans) {
  const records = new Map([...referenceSpans, ...spans].map(span => [traceSpanKey(span), span]));
  const visible = new Map(spans.map(span => [traceSpanKey(span), span]));
  const all = [...records.values()];
  const timed = all.filter(validTiming);
  const origin = timed.reduce((value, span) => Math.min(value, span.start), 0);
  const end = timed.reduce((value, span) => Math.max(value, span.start + span.duration), 0);
  const extent = end - origin;
  const range = Number.isFinite(extent) && extent > 0 ? extent : 1;
  const parentKey = (span: Span) => span.parentId
    ? traceSpanKey({ id: span.parentId, traceId: span.traceId }) : undefined;
  const children = new Map<string, Span[]>();
  const roots: Span[] = [];
  for (const span of all) {
    const parent = parentKey(span);
    if (!parent || parent === traceSpanKey(span) || !records.has(parent)) roots.push(span);
    else {
      const siblings = children.get(parent);
      if (siblings) siblings.push(span);
      else children.set(parent, [span]);
    }
  }
  const byStart = (a: Span, b: Span) =>
    (Number.isFinite(a.start) ? a.start : Infinity) - (Number.isFinite(b.start) ? b.start : Infinity);
  roots.sort(byStart);
  for (const siblings of children.values()) siblings.sort(byStart);
  const visited = new Set<string>();
  const ordered: { span: Span; key: string; depth: number; left: number; width: number; timed: boolean }[] = [];
  function visit(root: Span) {
    const stack = [{ span: root, depth: 0 }];
    while (stack.length) {
      const { span, depth } = stack.pop()!;
      const key = traceSpanKey(span);
      if (visited.has(key)) continue;
      visited.add(key);
      const selected = visible.get(key);
      if (selected) {
        const timed = validTiming(selected);
        ordered.push({ span: selected, key, depth, timed,
          left: timed ? Math.max(0, Math.min(100, (selected.start - origin) / range * 100)) : 0,
          width: timed ? Math.max(0, Math.min(100, selected.duration / range * 100)) : 0 });
      }
      const descendants = children.get(key) ?? [];
      for (let index = descendants.length - 1; index >= 0; index--)
        stack.push({ span: descendants[index], depth: depth + 1 });
    }
  }
  roots.forEach(visit);
  // Malformed parent cycles still render once and never recurse indefinitely.
  [...all].sort(byStart).forEach(span => { if (!visited.has(traceSpanKey(span))) visit(span); });
  return { rows: ordered, origin, range, duration: Number.isFinite(extent) ? extent : 0,
    invalidCount: spans.filter(span => !validTiming(span)).length };
}

export const formatSpanMilliseconds = (value: number) =>
  `${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value)} ms`;
