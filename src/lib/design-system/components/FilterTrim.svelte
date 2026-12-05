<script lang="ts">
import { trimRangeError, type FilterMetric, type FilterTrimRange } from "../filter-state";
import Combobox from "./Combobox.svelte";
import NumberField from "./NumberField.svelte";
import Tooltip from "./Tooltip.svelte";
import ButtonGroup from "./ButtonGroup.svelte";

let {
  metrics = [],
  trims = [],
  disabled = false,
  layout = "inline",
  onadd,
}: {
  metrics?: FilterMetric[];
  trims?: FilterTrimRange[];
  disabled?: boolean;
  layout?: "inline" | "row";
  onadd?: (trim: FilterTrimRange) => void;
} = $props();
let metric = $state("");
let min = $state<number>();
let max = $state<number>();
const listedMetrics = $derived.by(() => {
  const entries = new Map(metrics.map((item) => [item.key, item]));
  for (const trim of trims) {
    if (!entries.has(trim.metric)) entries.set(trim.metric, { key: trim.metric });
  }
  return [...entries.values()];
});
const options = $derived(
  listedMetrics.map((item) => ({
    value: item.key,
    label: item.label ?? item.key,
    disabled: item.key === metric || trims.some((trim) => trim.metric === item.key),
  })),
);
const metricWidth = $derived(
  Math.max(8, Math.min(24, ...listedMetrics.map((item) => (item.label ?? item.key).length))),
);
const rangeError = $derived(trimRangeError({ metric, min, max }));
const unavailable = $derived(
  !metrics.some((item) => item.key === metric) || trims.some((trim) => trim.metric === metric),
);
const error = $derived(min !== undefined || max !== undefined ? rangeError : "");
function add() {
  if (disabled || rangeError || unavailable) return;
  onadd?.({ metric, min, max });
  metric = "";
  min = undefined;
  max = undefined;
}
</script>

<fieldset {disabled} class:filter-row={layout === "row"}>
  <legend class="sr-only">Metric trim</legend>
  <div class="row-label">
    <span>Trim</span>
    <Tooltip
      content="Bounds are inclusive and apply to individual records. Enter at least one bound. Time values are in ms."
      label="Trim units and bounds"
    />
  </div>
  <div class="trim-controls">
    <div
      class="trim-metric"
      style:width={layout === "row" ? "var(--filter-key-width, 144px)" : `calc(${metricWidth}ch + 40px)`}
    >
      <Combobox
        label="Trim metric"
        showLabel={false}
        bind:value={metric}
        {options}
        {disabled}
        compact
        placeholder="Metric"
      />
    </div>
    <div class="trim-value">
      <NumberField label="Minimum" bind:value={min} step="any" {disabled} {error} />
    </div>
    <span class="to">to</span>
    <div class="trim-value">
      <NumberField label="Maximum" bind:value={max} step="any" {disabled} {error} />
    </div>
  </div>
  <ButtonGroup label="Trim actions" align="start">
    <button
      type="button"
      aria-label="Add trim"
      disabled={disabled || !!rangeError || unavailable}
      onclick={add}
    >
      Add
    </button>
  </ButtonGroup>
</fieldset>

<style>
fieldset {
  display: grid;
  grid-template-columns: max-content minmax(max-content, 1fr) auto;
  align-items: start;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
fieldset:not(.filter-row) {
  overflow-x: auto;
}
.filter-row {
  display: grid;
  grid-column: 1 / -1;
  grid-row: 3;
  grid-template-columns: var(--filter-row-label-width, 64px) minmax(max-content, 1fr) auto;
  align-items: start;
  gap: 12px;
}
.filter-row .trim-controls {
  display: grid;
  grid-template-columns: repeat(3, var(--filter-priority-width));
  column-gap: var(--filter-priority-gap);
}
.filter-row .trim-metric,
.filter-row .trim-value {
  width: var(--filter-key-width, 144px);
}
.filter-row .trim-value {
  grid-row: 1;
  grid-column: 2;
}
.filter-row .trim-metric {
  grid-column: 1;
  grid-row: 1;
}
.filter-row .trim-value:last-child,
.filter-row .to {
  grid-column: 3;
  grid-row: 1;
}
.filter-row .to {
  justify-self: start;
  margin-left: -30px;
}
.row-label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: var(--control-height);
  color: var(--ink);
  font-size: var(--font-size-ui);
  white-space: nowrap;
}
.trim-controls {
  display: flex;
  flex-wrap: nowrap;
  width: max-content;
  align-items: start;
  gap: 8px;
  min-width: 0;
  font-size: var(--font-size-ui);
}
.trim-metric {
  min-width: 0;
  max-width: 100%;
  flex-shrink: 0;
}
.trim-value {
  width: 8ch;
  flex: 0 0 8ch;
}
.trim-value :global(.form-field > label) {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.trim-controls :global(.form-field.invalid input[aria-invalid="true"]) {
  border-color: var(--danger);
  background: var(--danger-bg);
  color: var(--danger);
}
.to {
  padding-top: calc((var(--control-height) - var(--line-height-ui)) / 2);
  color: var(--muted);
  font-size: var(--font-size-ui);
  flex-shrink: 0;
  white-space: nowrap;
}
</style>
