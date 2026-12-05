<script lang="ts">
  import { truncateFilterValue } from '../filter-values.js';

  export interface ActiveFilter {
    key: string;
    label: string;
    value: string;
    /** Alternative values rendered together in one OR pill. */
    values?: string[];
    /** Ordered priorities, displayed as "label one then two". */
    steps?: string[];
    operator?: 'eq' | 'neq';
    error?: string;
    removable?: boolean;
  }

  let {
    filters = [],
    label = 'Active filters',
    emptyLabel = 'No filters applied',
    onRemove,
    onClear,
    disabled = false,
  }: {
    filters?: ActiveFilter[];
    label?: string;
    emptyLabel?: string;
    onRemove?: (key: string) => void;
    onClear?: () => void;
    disabled?: boolean;
  } = $props();
</script>

<div class="filter-list" role="group" aria-label={label}>
  {#if filters.length}
    <ul class="filter-pills" aria-label={label}>
      {#each filters as filter (filter.key)}
        <li class="filter-pill" class:filter-pill-or={(filter.values?.length ?? 0) > 1} class:invalid={!!filter.error} title={filter.error}>
          <span>{filter.label}{filter.steps ? ' ' : filter.operator === 'neq' ? ' ≠ ' : ': '}{#each filter.steps ?? filter.values ?? [filter.value] as value, index}
            {#if index > 0}{#if filter.steps}<span class="filter-then">{' '}then{' '}</span>{:else}<strong class="filter-or">{' '}OR{' '}</strong>{/if}{/if}<b title={value}>{truncateFilterValue(value)}</b>
          {/each}</span>
          {#if filter.error}<span class="sr-only">{filter.error}</span>{/if}
          {#if onRemove && filter.removable !== false}
            <button type="button" {disabled} aria-label={filter.operator === 'neq'
              ? `Remove ${filter.label} exclusion ${filter.value}` : `Remove ${filter.label} filter`}
              onclick={() => onRemove?.(filter.key)}>×</button>
          {/if}
        </li>
      {/each}
    </ul>
    {#if onClear && filters.some(filter => filter.removable !== false)}
      <button type="button" class="filter-clear" {disabled} onclick={onClear}>Clear all</button>
    {/if}
  {:else}
    <span class="filter-list-empty">{emptyLabel}</span>
  {/if}
  <span class="sr-only" role="status">{filters.length
    ? `${label}: ${filters.length} filter${filters.length === 1 ? '' : 's'}`
    : emptyLabel}</span>
</div>

<style>
  .filter-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
    margin-bottom: 12px;
  }
  .filter-pills {
    list-style: none;
    padding: 0;
    margin: 0;
    min-width: 0;
  }
  .filter-pill {
    max-width: 100%;
  }
  .filter-pill.filter-pill-or {
    border: 1px dashed var(--accent);
  }
  .filter-pill > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .filter-pill button {
    flex-shrink: 0;
  }
  .filter-pill.invalid {
    border: 1px solid var(--danger);
    background: var(--danger-bg);
    color: var(--danger);
  }
  .filter-pill.invalid button,
  .filter-pill.invalid .filter-or {
    color: inherit;
  }
  .filter-or {
    font-weight: 700;
    white-space: pre;
    color: var(--ink);
  }
  .filter-then {
    white-space: pre;
  }
  .filter-list-empty {
    color: var(--muted);
    font-size: var(--font-size-ui);
  }
  button:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: 2px;
  }
</style>
