import type { FilterSchema, FilterState } from './filter-state';
import type { TableColumn } from './types';
import { TABLE_GROUP_COUNT } from './table-filtering';

const integer = /^[+-]?\d+$/;
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const maxSuggestedValues = 20;

function suggestedValues(values: unknown[]) {
  const choices = new Set<string>();
  for (const value of values) {
    if (typeof value !== 'string' || value.length > 80) return undefined;
    choices.add(value);
    if (choices.size > maxSuggestedValues) return undefined;
  }
  return choices.size ? [...choices].sort().map(value => ({ value, label: value || '(empty)' })) : undefined;
}

function numericValue(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'string' || !numeric.test(value)) return false;
  return integer.test(value) || Number.isFinite(Number(value));
}

/** Derive available controls from actual columns and supplied record values. */
export function tableFilterSchema<T extends object>(
  rows: T[], columns: TableColumn<T>[],
  capabilities: { allowGrouping?: boolean; allowSorting?: boolean } = {},
): FilterSchema {
  const fields = columns.filter(column => typeof column.key !== 'symbol');
  return {
    requireTime: false,
    ...capabilities,
    properties: fields.map(column => {
      const values = rows.map(row => row[column.key]).filter(value => value !== null && value !== undefined);
      const property = { key: String(column.key), label: column.label };
      if (values.length && values.every(value => typeof value === 'boolean'))
        return { ...property, type: 'boolean' as const, quickToggle: true };
      // Suggest only values the table displays directly, never raw data behind a formatter.
      const options = !column.format && !column.cell ? suggestedValues(values) : undefined;
      return options ? { ...property, options } : property;
    }),
    metrics: fields.filter(column => rows.some(row => numericValue(row[column.key])))
      .map(column => ({ key: String(column.key), label: column.label })),
    aggregateMetrics: capabilities.allowGrouping === false ? [] : [{ key: TABLE_GROUP_COUNT, label: 'Record count' }],
  };
}

/** Grouping, sorting and numeric trims operate on the visible columns. */
export function validateTableFilterState<T extends object>(state: FilterState, columns: TableColumn<T>[]): string[] {
  const fields = new Set(columns.filter(column => typeof column.key !== 'symbol').map(column => String(column.key)));
  const errors: string[] = [];
  for (const key of new Set([...state.groupBy, ...state.trims.map(trim => trim.metric)])) {
    if (!fields.has(key)) errors.push(`Choose a column from this table: ${key}.`);
  }
  for (const sort of state.sortBy) {
    if (sort.key === TABLE_GROUP_COUNT) {
      if (!state.groupBy.length) errors.push('Group records before sorting by record count.');
    } else if (!fields.has(sort.key)) errors.push(`Choose a sort column from this table: ${sort.key}.`);
  }
  return errors;
}
