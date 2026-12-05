<script lang="ts">
  import type { Snippet } from "svelte";
  import type { FilterMetric, FilterProperty, FilterSort } from "../filter-state";
  import Combobox from "./Combobox.svelte";

  let {
    sorts = [{ key: "time", direction: "desc" }],
    groupBy = [],
    properties = [],
    aggregateMetrics = [],
    includeTime = true,
    disabled = false,
    layout = "inline",
    actions,
    onchange,
  }: {
    sorts?: FilterSort[];
    groupBy?: string[];
    properties?: FilterProperty[];
    aggregateMetrics?: FilterMetric[];
    includeTime?: boolean;
    disabled?: boolean;
    layout?: "inline" | "row";
    actions?: Snippet;
    onchange?: (sorts: FilterSort[]) => void;
  } = $props();
  const defaultKey = $derived(includeTime ? "time" : properties[0]?.key ?? aggregateMetrics[0]?.key ?? groupBy[0] ?? "time");
  const sort = $derived<FilterSort>(sorts[0]?.key.trim() ? sorts[0] : { key: defaultKey, direction: "desc" });
  const options = $derived.by(() => {
    const keys = [
      ...(includeTime ? ["time"] : []),
      ...groupBy,
      ...properties.map((property) => property.key),
      ...aggregateMetrics.map((metric) => metric.key),
    ];
    return [
      ...[...new Set(keys.filter(Boolean))].map((key) => ({
        value: key,
        label:
          key === "time" ? "Time" : properties.find((property) => property.key === key)?.label ??
          aggregateMetrics.find((metric) => metric.key === key)?.label ??
          key,
      })),
    ];
  });
  function update(patch: Partial<FilterSort>) {
    const next = { ...sort, ...patch };
    onchange?.([{ ...next, key: next.key.trim() || defaultKey }]);
  }
</script>

<fieldset {disabled} class:filter-row={layout === "row"}>
  <legend class="sr-only">Sort by</legend>
  <span class="control-label" aria-hidden="true">Sort by:</span>
  <div class="sort-key">
    <Combobox
      label="Sort by"
      showLabel={false}
      value={sort.key}
      {disabled}
      allowCustom
      compact
      {options}
      onchange={(key) => update({ key })}
    />
  </div>
  <div class="direction">
    <Combobox
      label="Sort direction"
      showLabel={false}
      value={sort.direction}
      disabled={disabled || !sort.key}
      compact
      options={[
        { value: "asc", label: "Asc" },
        { value: "desc", label: "Desc" },
      ]}
      onchange={(direction) => update({ direction: direction as "asc" | "desc" })}
    />
  </div>
  {#if actions}
    <div class="row-actions">{@render actions()}</div>
  {/if}
</fieldset>

<style>
  fieldset {
    display: flex;
    align-items: start;
    gap: 8px;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }
  .control-label {
    padding-top: calc((var(--control-height) - var(--line-height-ui)) / 2);
    color: var(--ink);
    font-size: var(--font-size-ui);
    white-space: nowrap;
  }
  .sort-key {
    width: var(--filter-key-width, 160px);
    min-width: 0;
  }
  .direction {
    width: calc(4ch + 40px);
    min-width: 0;
    flex-shrink: 0;
    font-size: var(--font-size-ui);
  }
  .row-actions {
    min-width: 0;
  }
</style>
