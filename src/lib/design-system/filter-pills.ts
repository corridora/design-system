import type { ActiveFilter } from "./components/FilterList.svelte";
import { sortKeyError, type FilterSchema, type FilterState } from "./filter-state";

/** Grouping and sorting are ordered chains, never OR alternatives. */
export function filterOrderPills(state: FilterState, schema: FilterSchema): ActiveFilter[] {
  const label = (key: string) =>
    schema.groupingProperties?.find((property) => property.key === key)?.label ??
    schema.properties.find((property) => property.key === key)?.label ??
    schema.aggregateMetrics?.find((metric) => metric.key === key)?.label ??
    (key === "time" ? "Time" : key || "Choose a key");
  const pills: ActiveFilter[] = [];
  if (state.groupBy.length) {
    const steps = state.groupBy.map(label);
    const error =
      schema.requireTime && state.groupBy[0] !== "time"
        ? "Time must be the first grouping on this page."
        : state.groupBy.some((key) => !key.trim())
          ? "Choose a grouping key."
          : new Set(state.groupBy).size !== state.groupBy.length
            ? "Grouping keys cannot repeat."
            : "";
    pills.push({ key: "group-by", label: "Group by", value: steps.join(" then "), steps, error,
      removable: !(schema.requireTime && state.groupBy.length === 1 && state.groupBy[0] === "time") });
  }
  if (state.sortBy.length) {
    const steps = state.sortBy.map(
      (sort) => `${label(sort.key)} ${sort.direction === "asc" ? "Asc" : "Desc"}`,
    );
    const error =
      new Set(state.sortBy.map((sort) => sort.key)).size !== state.sortBy.length
        ? "Sort keys cannot repeat."
        : (state.sortBy
            .map((sort) => sortKeyError(sort.key, state.groupBy, schema.aggregateMetrics,
              [...schema.properties, ...(schema.groupingProperties ?? [])]))
            .find(Boolean) ?? "");
    pills.push({ key: "sort-by", label: "Sort by", value: steps.join(" then "), steps, error });
  }
  return pills;
}
