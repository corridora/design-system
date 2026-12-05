import type { ComboboxOption } from "./combobox";

export type FilterValue = string | boolean;
export type FilterOperator = "eq" | "neq";
export interface FilterProperty {
  key: string;
  label?: string;
  type?: "string" | "boolean";
  /** Suggested values for autocomplete. */
  options?: ComboboxOption[];
  operators?: readonly FilterOperator[];
  /** A new value replaces the existing condition when false. */
  multiple?: boolean;
  /** Show a shortcut for the true value of a boolean property. */
  quickToggle?: boolean;
}
export interface FilterMetric {
  key: string;
  label?: string;
  time?: boolean;
}
export interface FilterCondition {
  key: string;
  operator: FilterOperator;
  value: FilterValue;
}
export interface FilterTrimRange {
  metric: string;
  min?: number;
  max?: number;
}
export interface FilterSort {
  key: string;
  direction: "asc" | "desc";
}
export interface FilterState {
  conditions: FilterCondition[];
  trims: FilterTrimRange[];
  groupBy: string[];
  sortBy: FilterSort[];
}
export interface FilterSchema {
  properties: FilterProperty[];
  /** Opt in to bare text through a search condition. Literal-only searches keep colons as text. */
  textSearch?: { key: string; label?: string; literalOnly?: boolean };
  /** Table grouping capability; FilterBuilder has no grouping controls. */
  allowGrouping?: boolean;
  /** @deprecated FilterBuilder has no sorting controls; sorting belongs to table headers. */
  allowSorting?: boolean;
  /** Known-value filters displayed as aligned rows in their own sections. */
  propertyGroups?: { label: string; keys: string[]; editor?: 'select' | 'vitals' }[];
  /** Known grouping dimensions, separate from property filter controls. */
  groupingProperties?: FilterProperty[];
  metrics: FilterMetric[];
  aggregateMetrics?: FilterMetric[];
  /** Pin time as the first grouping; explicit false permits non-temporal snapshot tables. */
  requireTime?: boolean;
}

/** Hosts retain query grouping and ordering independently of the filter editor. */
export function createFilterState(): FilterState {
  return {
    conditions: [],
    trims: [],
    groupBy: ["time"],
    sortBy: [{ key: "time", direction: "desc" }],
  };
}

export function copyFilterState(state: FilterState): FilterState {
  return {
    conditions: state.conditions.map((condition) => ({ ...condition })),
    trims: state.trims.map((trim) => ({ ...trim })),
    groupBy: [...state.groupBy],
    sortBy: state.sortBy.map((sort) => ({ ...sort })),
  };
}

export function coerceFilterValue(value: string, property?: FilterProperty): FilterValue {
  return property?.type === "boolean" ? !["", "0", "false"].includes(value.toLowerCase()) : value;
}

/** Exactly one key:value or key!:value, with optional single/double quoted value. */
export function parseFilterInput(
  input: string,
  properties: FilterProperty[] = [],
): FilterCondition {
  const match = input
    .trim()
    .match(/^([^\s:!'"\\]+)(!:|:)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s'"\\]+)$/u);
  if (!match)
    throw new Error("Enter one key:value or key!:value pair. Quote values containing spaces.");
  const [, key, operator, raw] = match;
  const value =
    raw.startsWith('"') || raw.startsWith("'")
      ? raw.slice(1, -1).replace(/\\([\\'"])/g, "$1")
      : raw;
  const property = properties.find((item) => item.key === key);
  if (property?.type === "boolean" && !/^(?:true|false|1|0)$/i.test(value))
    throw new Error(`Enter true or false for ${property.label ?? key}.`);
  return {
    key,
    operator: operator === "!:" ? "neq" : "eq",
    value: coerceFilterValue(value, property),
  };
}

export function addFilterCondition(
  conditions: FilterCondition[],
  condition: FilterCondition,
): FilterCondition[] {
  return conditions.some(
    (item) =>
      item.key === condition.key &&
      item.operator === condition.operator &&
      item.value === condition.value,
  )
    ? conditions
    : [...conditions, condition];
}

export function validateFilterCondition(condition: FilterCondition, property?: FilterProperty): string {
  if (property?.operators && !property.operators.includes(condition.operator))
    return `${property.label ?? property.key} does not support this operator.`;
  return "";
}

/** Replace single values and give equivalent boolean expressions one representation. */
export function setFilterCondition(
  conditions: FilterCondition[], condition: FilterCondition, property?: FilterProperty,
): FilterCondition[] {
  if (property?.type === "boolean") {
    const truth = coerceFilterValue(String(condition.value), property) === true;
    condition = { ...condition, operator: "eq", value: condition.operator === "eq" ? truth : !truth };
  }
  if (property?.multiple !== false && property?.type !== "boolean")
    return addFilterCondition(conditions, condition);

  const index = conditions.findIndex(item => item.key === condition.key);
  if (index < 0) return [...conditions, condition];
  return conditions.flatMap((item, position) => position === index ? [condition] : item.key === condition.key ? [] : [item]);
}

export interface FilterConditionGroup {
  id: string;
  key: string;
  operator: "eq" | "neq";
  values: FilterValue[];
}

/** Equalities for one key are OR; groups and individual exclusions are AND. */
export function groupFilterConditions(conditions: FilterCondition[]): FilterConditionGroup[] {
  const groups: FilterConditionGroup[] = [];
  for (const condition of conditions) {
    const id = JSON.stringify(
      condition.operator === "eq" ? [condition.key, "eq"] : [condition.key, "neq", condition.value],
    );
    const existing = groups.find((group) => group.id === id);
    if (existing) {
      if (!existing.values.includes(condition.value)) existing.values.push(condition.value);
    } else
      groups.push({
        id,
        key: condition.key,
        operator: condition.operator,
        values: [condition.value],
      });
  }
  return groups;
}

export function displayFilterValue(value: FilterValue): string {
  return typeof value === "boolean" ? String(value) : value === "" ? '""' : value;
}

/** Boolean alternatives must describe one truth value, including negated aliases. */
export function booleanFilterError(
  property: FilterProperty | undefined,
  conditions: FilterCondition[],
): string {
  if (property?.type !== "boolean") return "";
  const values = new Set(
    conditions
      .filter((condition) => condition.key === property.key)
      .map((condition) => {
        const value = coerceFilterValue(String(condition.value), property) === true;
        return condition.operator === "neq" ? !value : value;
      }),
  );
  return values.size > 1
    ? `${property.label ?? property.key} cannot require both true and false.`
    : "";
}

export function formatTrimRange(trim: FilterTrimRange): string {
  if (trim.min !== undefined && trim.max !== undefined)
    return `${trim.min} <= value <= ${trim.max}`;
  if (trim.min !== undefined) return `${trim.min} <= value`;
  if (trim.max !== undefined) return `value <= ${trim.max}`;
  return "No bounds set";
}

export function trimRangeError(trim: FilterTrimRange): string {
  if (trim.min === undefined && trim.max === undefined) return "Enter a minimum or maximum.";
  if ([trim.min, trim.max].some((value) => value !== undefined && !Number.isFinite(value)))
    return "Bounds must be finite numbers.";
  if (trim.min !== undefined && trim.max !== undefined && trim.min > trim.max)
    return "Minimum cannot exceed maximum.";
  return "";
}

export function sortKeyError(
  key: string,
  groupBy: string[],
  aggregates: FilterMetric[] = [],
  properties: FilterProperty[] = [],
): string {
  if (!key.trim()) return "Choose a sort key.";
  return groupBy.length &&
    !groupBy.includes(key) &&
    !aggregates.some((metric) => metric.key === key) &&
    !properties.some((property) => property.key === key) &&
    key !== "time"
    ? "Choose a supported sort key."
    : "";
}

export function validateFilterState(state: FilterState, schema: FilterSchema): string[] {
  const errors: string[] = [];
  const properties = new Map(schema.properties.map(property => [property.key, property]));
  for (const condition of state.conditions) {
    const error = validateFilterCondition(condition, properties.get(condition.key));
    if (error) errors.push(error);
  }
  for (const property of schema.properties) {
    const error = booleanFilterError(property, state.conditions);
    if (error) errors.push(error);
    if (property.multiple === false && state.conditions.filter(condition => condition.key === property.key).length > 1)
      errors.push(`Choose one value for ${property.label ?? property.key}.`);
  }
  if (schema.requireTime && state.groupBy[0] !== "time")
    errors.push("Time must be the first grouping on this page.");
  if (state.groupBy.some((key) => !key.trim())) errors.push("Choose a grouping key.");
  if (new Set(state.groupBy).size !== state.groupBy.length)
    errors.push("Grouping keys cannot repeat.");
  if (new Set(state.sortBy.map((sort) => sort.key)).size !== state.sortBy.length)
    errors.push("Sort keys cannot repeat.");
  if (new Set(state.trims.map((trim) => trim.metric)).size !== state.trims.length)
    errors.push("Each metric can only have one trim.");
  for (const sort of state.sortBy) {
    const error = sortKeyError(sort.key, state.groupBy, schema.aggregateMetrics,
      [...schema.properties, ...(schema.groupingProperties ?? [])]);
    if (error) errors.push(`${sort.key || "Sort"}: ${error}`);
  }
  for (const trim of state.trims) {
    if (!schema.metrics.some((metric) => metric.key === trim.metric))
      errors.push(`Unknown trim metric: ${trim.metric}.`);
    const error = trimRangeError(trim);
    if (error) errors.push(`${trim.metric}: ${error}`);
  }
  return errors;
}

export function filterGroupingKeys(groupBy: string[], requireTime = false): string[] {
  return requireTime ? ["time", ...groupBy.filter((key) => key !== "time")] : groupBy;
}

export function changeFilterGrouping(state: FilterState, keys: string[], requireTime = false): FilterState {
  const groupBy = filterGroupingKeys(keys, requireTime);
  const defaultSort =
    state.sortBy.length === 1 &&
    state.sortBy[0].key === "time" &&
    state.sortBy[0].direction === "desc";
  return {
    ...state,
    groupBy,
    sortBy:
      defaultSort && groupBy[0]?.trim() && !groupBy.includes("time")
        ? [{ key: groupBy[0], direction: "desc" }]
        : state.sortBy,
  };
}
