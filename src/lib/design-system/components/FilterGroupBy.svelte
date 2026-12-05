<script lang="ts">
  import type { Snippet } from "svelte";
  import type { FilterProperty } from "../filter-state";
  import Combobox from "./Combobox.svelte";

  let {
    keys = ["time"],
    properties = [],
    requireTime = false,
    includeTime = true,
    disabled = false,
    layout = "inline",
    actions,
    onchange,
  }: {
    keys?: string[];
    properties?: FilterProperty[];
    /** Retained for compatibility; time remains an optional grouping choice. */
    requireTime?: boolean;
    includeTime?: boolean;
    disabled?: boolean;
    layout?: "inline" | "row";
    actions?: Snippet;
    onchange?: (keys: string[]) => void;
  } = $props();
  const options = $derived([
    { value: "", label: "None", pinned: true },
    ...(includeTime || requireTime ? [{ value: "time", label: "Time" }] : []),
    ...properties
      .filter((property) => property.key !== "time")
      .map((property) => ({
        value: property.key,
        label: property.label ?? property.key,
      })),
  ]);
</script>

<fieldset {disabled} class:filter-row={layout === "row"}>
  <legend class="sr-only">Group by</legend>
  <span class="control-label" aria-hidden="true">Group by:</span>
  <div class="group-key">
    <Combobox
      label="Group by"
      showLabel={false}
      value={keys[0] ?? ""}
      {disabled}
      allowCustom
      compact
      {options}
      onchange={(key) => onchange?.(key ? [key] : [])}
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
  .group-key {
    width: var(--filter-key-width, 160px);
    min-width: 0;
  }
  .row-actions {
    min-width: 0;
  }
</style>
