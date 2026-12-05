import { groupFilterConditions, type FilterSort, type FilterState } from './filter-state';

/** Synthetic aggregate key; ordinary columns named count retain their own values. */
export const TABLE_GROUP_COUNT = '__group_count';

export interface TableRowGroup {
  id: string;
  key: string;
  value: unknown;
  count: number;
}

const field = <T extends object>(row: T, key: string): unknown =>
  (row as Record<string, unknown>)[key];

/** Literal keys take precedence over dotted paths at each record level. */
function conditionField(row: object, key: string): unknown {
  let value: unknown = row;
  while (value !== null && typeof value === 'object') {
    if (Object.hasOwn(value, key)) return field(value, key);
    const dot = key.indexOf('.');
    if (dot < 1) return undefined;
    const part = key.slice(0, dot);
    if (!Object.hasOwn(value, part)) return undefined;
    value = field(value, part);
    key = key.slice(dot + 1);
  }
  return undefined;
}

const integer = /^[+-]?\d+$/;
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function numericValue(value: unknown): number | bigint | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return value;
  if (typeof value !== 'string' || !numeric.test(value)) return null;
  if (integer.test(value)) return BigInt(value);
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Canonical JSON avoids object identity and property insertion order differences. */
function structuredText(value: unknown): string {
  const ancestors = new WeakSet<object>();
  function canonical(entry: unknown): unknown {
    if (typeof entry === 'bigint') return String(entry);
    if (!entry || typeof entry !== 'object') return entry;
    if (ancestors.has(entry)) return '[Circular reference]';
    if (entry instanceof Date) return entry.toJSON();
    ancestors.add(entry);
    const result = Array.isArray(entry) ? entry.map(canonical)
      : Object.fromEntries(Object.keys(entry).sort().map(key => [key, canonical((entry as Record<string, unknown>)[key])]));
    ancestors.delete(entry);
    return result;
  }
  return JSON.stringify(canonical(value)) ?? String(value);
}

export const tableValueText = (value: unknown): string =>
  value !== null && typeof value === 'object' ? structuredText(value) : String(value);

function matches(actual: unknown, expected: string | boolean): boolean {
  if (actual === null || actual === undefined) return false;
  if (typeof actual === 'object') {
    if (typeof expected !== 'string') return false;
    try { return structuredText(actual) === structuredText(JSON.parse(expected)); }
    catch { return false; }
  }
  return String(actual) === String(expected);
}

/** Equalities within one property are OR; property groups and exclusions are AND. */
export function filterTableRows<T extends object>(rows: T[], state: FilterState): T[] {
  const conditions = groupFilterConditions(state.conditions);
  return rows.filter(row => conditions.every(condition => {
    const actual = conditionField(row, condition.key);
    const matching = condition.values.some(value => matches(actual, value));
    return condition.operator === 'eq' ? matching : !matching;
  }) && state.trims.every(trim => {
    const value = numericValue(field(row, trim.metric));
    if (value === null) return false;
    return (trim.min === undefined || value >= trim.min) &&
      (trim.max === undefined || value <= trim.max);
  }));
}

const missing = (value: unknown) => value === null || value === undefined ||
  typeof value === 'number' && Number.isNaN(value);

/** Missing measurements stay last for either direction. */
function compareValues(left: unknown, right: unknown, direction: FilterSort['direction'] = 'asc'): number {
  if (missing(left) || missing(right)) return Number(missing(left)) - Number(missing(right));
  const leftNumber = numericValue(left), rightNumber = numericValue(right);
  const text = (value: unknown) => typeof value === 'object' ? structuredText(value) : String(value);
  const compared = leftNumber !== null && rightNumber !== null
    ? leftNumber < rightNumber ? -1 : leftNumber > rightNumber ? 1 : 0
    : typeof left === 'boolean' && typeof right === 'boolean'
      ? Number(left) - Number(right)
      : text(left).localeCompare(text(right));
  return direction === 'desc' ? -compared : compared;
}

function sortRows<T extends object>(rows: T[], sorts: FilterSort[]): T[] {
  return rows.map((row, index) => ({ row, index })).sort((left, right) => {
    for (const sort of sorts) {
      // Count belongs to groups; individual rows have no synthetic count order.
      if (sort.key === TABLE_GROUP_COUNT) continue;
      const compared = compareValues(field(left.row, sort.key), field(right.row, sort.key), sort.direction);
      if (compared) return compared;
    }
    return left.index - right.index;
  }).map(entry => entry.row);
}

/** Type tags keep missing values, empty strings, and numeric strings distinct. */
function groupValue(value: unknown): unknown {
  if (value === null) return ['null'];
  if (value === undefined) return ['undefined'];
  if (typeof value === 'number' && !Number.isFinite(value)) return ['number', String(value)];
  if (typeof value === 'bigint') return ['bigint', String(value)];
  if (typeof value === 'object') return ['object', structuredText(value)];
  return [typeof value, value];
}

/** Arrange complete results before pagination; descriptors retain complete group counts. */
export function arrangeTableRows<T extends object>(
  rows: T[],
  groupBy: string[],
  sortBy: FilterSort[],
): { rows: T[]; groups: Map<T, TableRowGroup[]> } {
  const arranged: T[] = [];
  const groups = new Map<T, TableRowGroup[]>();
  const keys = [...new Set(groupBy.filter(Boolean))];

  function append(members: T[], depth: number, parents: TableRowGroup[]): void {
    if (depth === keys.length) {
      for (const row of sortRows(members, sortBy)) {
        arranged.push(row);
        groups.set(row, parents);
      }
      return;
    }

    const key = keys[depth];
    const siblings = new Map<string, { value: unknown; rows: T[] }>();
    for (const row of members) {
      const value = field(row, key);
      const identity = JSON.stringify(groupValue(value));
      const sibling = siblings.get(identity);
      if (sibling) sibling.rows.push(row);
      else siblings.set(identity, { value, rows: [row] });
    }

    const ordered = [...siblings.values()].sort((left, right) => {
      for (const sort of sortBy) {
        const compared = sort.key === TABLE_GROUP_COUNT
          ? compareValues(left.rows.length, right.rows.length, sort.direction)
          : sort.key === key ? compareValues(left.value, right.value, sort.direction) : 0;
        if (compared) return compared;
      }
      return compareValues(left.value, right.value);
    });

    for (const sibling of ordered) {
      const path = [...parents.map(parent => [parent.key, groupValue(parent.value)]), [key, groupValue(sibling.value)]];
      const descriptor: TableRowGroup = {
        id: JSON.stringify(path), key, value: sibling.value, count: sibling.rows.length,
      };
      append(sibling.rows, depth + 1, [...parents, descriptor]);
    }
  }

  append(rows, 0, []);
  return { rows: arranged, groups };
}
