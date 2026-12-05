<script lang="ts">
import type { Snippet } from 'svelte';
import {
  addFilterCondition,
  booleanFilterError,
  coerceFilterValue,
  type FilterCondition,
  type FilterProperty,
} from "../filter-state";
import Combobox from "./Combobox.svelte";

let {
  property,
  conditions = [],
  disabled = false,
  layout = 'inline',
  actions,
  onchange,
}: {
  property: FilterProperty;
  conditions?: FilterCondition[];
  disabled?: boolean;
  layout?: 'inline' | 'row';
  actions?: Snippet;
  onchange?: (conditions: FilterCondition[]) => void;
} = $props();
let selection = $state("");
const uid = $props.id();
const error = $derived(booleanFilterError(property, conditions));
const options = $derived(
  (property.options ?? []).map((option) => ({
    ...option,
    disabled:
      option.disabled ||
      conditions.some(
        (condition) =>
          condition.key === property.key &&
          condition.operator === "eq" &&
          condition.value === coerceFilterValue(option.value, property),
      ),
  })),
);
function add(value: string) {
  if (!options.some((option) => option.value === value && !option.disabled)) return;
  onchange?.(
    addFilterCondition(conditions, {
      key: property.key,
      operator: "eq",
      value: coerceFilterValue(value, property),
    }),
  );
}
</script>

<div class="filter-select" class:filter-row={layout === 'row'} role="group" aria-label={`${property.label ?? property.key} filter`}>
  {#if layout === 'row'}<span class="row-label" aria-hidden="true">{property.label ?? property.key}</span>{/if}
  <div class="select-control">
    <Combobox
      label={property.label ?? property.key}
      showLabel={layout !== 'row'}
      compact={layout === 'row'}
      bind:value={selection}
      {options}
      {disabled}
      placeholder="Choose values…"
      invalid={!!error}
      describedBy={error ? `${uid}-error` : undefined}
      onchange={(value) => {
        if (property.options?.some((option) => option.value === value)) add(value);
        selection = "";
      }}
    />
    {#if error}
      <small id={`${uid}-error`} role="alert">{error}</small>
    {/if}
  </div>
  {#if actions}<div class="row-actions">{@render actions()}</div>{/if}
</div>

<style>
.filter-select {
  min-width: 0;
}
.filter-row {
  display: grid;
  grid-template-columns: var(--filter-row-label-width, 64px) minmax(max-content, 1fr) auto;
  align-items: start;
  gap: 12px;
}
.filter-row .select-control {
  width: var(--filter-key-width, 144px);
}
.row-label {
  padding-top: calc((var(--control-height) - var(--line-height-ui)) / 2);
  color: var(--ink);
  font-size: var(--font-size-ui);
  white-space: nowrap;
}
.row-actions {min-width: 0;}
small {
  display: block;
  margin-top: 5px;
  color: var(--danger);
  font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
}
</style>
