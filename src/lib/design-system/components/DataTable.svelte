<script lang="ts" generics="T extends object">
import { onMount } from 'svelte';
import { useTablePanel } from '../table-panel';
import {useRequestActivity,WAIT_FOR_DATA} from '../request-activity.svelte.js';
import DataUpdating from './DataUpdating.svelte';
import type { Snippet } from "svelte";
import type { TableColumn, TableAction, DataTableRenderers } from "../types.js";
import type { InlineContainer } from "../inline-detail.js";
import { fullWidthCell } from "../table-layout.js";
import { copyFilterState, type FilterSort, type FilterState } from "../filter-state";
import { arrangeTableRows, filterTableRows, tableValueText, type TableRowGroup } from "../table-filtering";
import { tableFilterSchema, validateTableFilterState } from "../table-filter-schema";
import Icon from "./Icon.svelte";
import InlineDetails from "./InlineDetails.svelte";
import ButtonGroup from "./ButtonGroup.svelte";
import FilterBuilder from "./FilterBuilder.svelte";
import Tooltip from "./Tooltip.svelte";
let {
  rows = [],
  columns = [],
  pageSize = 8,
  density = 'comfortable',
  rowKey,
  rowLabel,
  rowHref,
  rowLinkLabel = "Open full record",
  rowLinkIcon = "arrow-right",
  showPagination = true,
  showFiltering = true,
  filterState,
  recordsScope = 'all',
  sortable = true,
  serverSort,
  onServerSort,
  groupable = false,
  children,
  actions = [],
  rowActions,
  showDetailsAction = false,
  actionsLabel = "Actions",
  label = "Records",
  emptyLabel = "No matching data",
  expandable = true,
  onRowSelect,
  selectedRowKey,
  expandedRowKey: expanded = $bindable<string | null | undefined>(undefined),
  expandedRowKeys: expandedKeys = $bindable<string[]>([]),
  detail,
}: {
  rows?: T[];
  columns?: TableColumn<T>[];
  pageSize?: number;
  /** Row density affects presentation only, never the host page size. */
  density?: 'comfortable' | 'compact';
  rowKey?: (row: T) => string;
  rowLabel?: (row: T) => string;
  /** Direct record navigation rendered beside the expand chevron. */
  rowHref?: (row: T) => string;
  rowLinkLabel?: string;
  rowLinkIcon?: string;
  /** @deprecated The table toolbar has been removed. */
  showControls?: boolean;
  /** @deprecated The table toolbar has been removed. */
  showFilter?: boolean;
  showPagination?: boolean;
  /** Show a filter bar for the loaded records. */
  showFiltering?: boolean;
  /** Offer header sorting of the supplied records, including a loaded server page. */
  sortable?: boolean;
  /** Ordering applied by the host to the complete server result set. */
  serverSort?: FilterSort;
  /** Shift+click requests server ordering; ordinary clicks never call this handler. */
  onServerSort?: (sort: FilterSort) => void | Promise<void>;
  /** Opt into local grouping for complete record lists. */
  groupable?: boolean;
  /** Applied filters and grouping; header sorting overrides its initial ordering. */
  filterState?: FilterState;
  /** Page-scoped records retain their host pagination and query totals. */
  recordsScope?: 'all' | 'page';
  children?: Snippet<[DataTableRenderers]>;
  actions?: TableAction<T>[];
  rowActions?: Snippet<[T]>;
  showDetailsAction?: boolean;
  actionsLabel?: string;
  label?: string;
  emptyLabel?: string;
  expandable?: boolean;
  onRowSelect?: (row: T) => void;
  selectedRowKey?: string;
  /** Legacy single-row expansion. Use expandedRowKeys for independent disclosures. */
  expandedRowKey?: string | null;
  /** Rows expanded on arrival; bind to control multiple independent disclosures. */
  expandedRowKeys?: string[];
  detail?: Snippet<[row: T]>;
} = $props();
const registerTable = useTablePanel();
const activity=useRequestActivity();
onMount(() => registerTable?.());
const emptyFilterState = (): FilterState => ({ conditions: [], trims: [], groupBy: [], sortBy: [] });
let draft = $state(emptyFilterState());
let applied = $state(emptyFilterState());
const allowGrouping = $derived(groupable && recordsScope === 'all');
const currentFilters = $derived(filterState ?? {
  ...applied,
  groupBy: allowGrouping ? applied.groupBy : [],
});
const filterSchema = $derived(tableFilterSchema(rows, columns, { allowGrouping, allowSorting: false }));
const showFilterBar = $derived(showFiltering && filterState === undefined && filterSchema.properties.length > 0);
let localSort = $state<FilterSort | null>(null);
let sorting = $state(false);
let sortError = $state('');
const headerSorting = $derived(sortable && columns.some(column => column.sortable !== false && typeof column.key !== 'symbol'));
const sortingHelp = $derived(`Click a column heading to sort ${recordsScope === 'page' ? 'the loaded page' : 'loaded records'} locally. Click again to reverse the order. ${onServerSort ? 'Shift+click to sort all matching records on the server where supported.' : 'Server sorting is unavailable for this table.'}`);
const localSorts = $derived(!sortable ? [] : localSort ? [localSort] : serverSort ? [] : currentFilters.sortBy);
$effect(() => {
  serverSort?.key;
  serverSort?.direction;
  localSort = null;
});
function serverKey(column: TableColumn<T>): string | null {
  return column.serverSortKey === null ? null : column.serverSortKey ?? String(column.key);
}
function columnSort(column: TableColumn<T>): FilterSort | undefined {
  if (!sortable || column.sortable === false) return;
  if (localSort) return localSort.key === String(column.key) ? localSort : undefined;
  if (serverSort) return serverSort.key === serverKey(column) ? serverSort : undefined;
  return currentFilters.sortBy.find(sort => sort.key === String(column.key));
}
async function sortColumn(event: MouseEvent, column: TableColumn<T>) {
  if (!sortable || column.sortable === false || sorting) return;
  sortError = '';
  const current = columnSort(column);
  const direction = current?.direction === 'asc' ? 'desc' : 'asc';
  if (!event.shiftKey) {
    localSort = { key: String(column.key), direction };
    return;
  }
  const key = serverKey(column);
  if (!onServerSort || key === null) {
    sortError = `Server sorting is unavailable for ${column.label}. Click without Shift to sort locally.`;
    return;
  }
  if (activity?.busy) return;
  sorting = true;
  const finish = activity?.begin();
  try {
    await onServerSort({ key, direction });
    localSort = null;
    page = 0;
  } catch (cause) {
    sortError = cause instanceof Error ? cause.message : 'Server sorting failed. Try again.';
  } finally {
    finish?.();
    sorting = false;
  }
}
let page = $state(0);
let pending = $state<string[]>([]);
let actionMessage = $state("");
let actionFailed = $state(false);
const hasActions = $derived(
  (expandable && showDetailsAction) || actions.length > 0 || !!rowActions,
);
function key(row: T) {
  return rowKey?.(row) ?? JSON.stringify(row);
}
function name(row: T) {
  return rowLabel?.(row) ?? String(row[columns[0]?.key] ?? key(row));
}
const identities = new WeakMap<object, string>();
let nextIdentity = 0;
const instanceId = $props.id();
function recordKey(record: unknown, explicit?: string): string {
  if (explicit !== undefined) return explicit;
  if (record !== null && typeof record === "object") {
    let id = identities.get(record);
    if (!id) {
      id = `${instanceId}-${nextIdentity++}`;
      identities.set(record, id);
    }
    return id;
  }
  return `${typeof record}:${String(record)}`;
}
function detailId(id: string): string {
  return `${instanceId}-record-details-${encodeURIComponent(id)}`;
}
function isExpanded(id: string): boolean {
  return expanded !== undefined ? expanded === id : expandedKeys.includes(id);
}
function toggleExpanded(id: string) {
  if (expanded !== undefined) {
    expanded = expanded === id ? null : id;
    return;
  }
  expandedKeys = isExpanded(id) ? expandedKeys.filter(key => key !== id) : [...expandedKeys, id];
}
function recordData(record: unknown): InlineContainer {
  return record !== null && typeof record === "object"
    ? (record as InlineContainer)
    : { Value: record };
}
const columnCount = $derived(columns.length + Number(expandable) + Number(hasActions));
const filtered = $derived(filterTableRows(rows, currentFilters));
const arrangement = $derived(arrangeTableRows(filtered, currentFilters.groupBy, localSorts));
const ordered = $derived(arrangement.rows);
const filteringKey = $derived(JSON.stringify([currentFilters, localSorts]));
$effect(() => {
  filteringKey;
  page = 0;
});
const total = $derived(Math.max(1, Math.ceil(ordered.length / pageSize)));
$effect(() => {
  page = Math.min(page, total - 1);
});
const visible = $derived(
  showPagination
    ? ordered.slice(Math.min(page, total - 1) * pageSize, (Math.min(page, total - 1) + 1) * pageSize)
    : ordered,
);
function groupValue(group: TableRowGroup, row: T): string {
  if (group.value === null || group.value === undefined) return 'Not set';
  if (group.value === '') return '(empty)';
  const column = columns.find(column => String(column.key) === group.key);
  return column?.format ? column.format(group.value as T[keyof T], row) : tableValueText(group.value);
}
function toggle(row: T) {
  if(onRowSelect && activity?.busy)return;
  const id = key(row);
  if (expandable) toggleExpanded(id);
  onRowSelect?.(row);
}
function actionKey(action: TableAction<T>, row: T) {
  return JSON.stringify([key(row), action.id]);
}
function disabled(action: TableAction<T>, row: T) {
  return (
    !!activity?.busy ||
    pending.includes(actionKey(action, row)) ||
    (typeof action.disabled === "function" ? action.disabled(row) : !!action.disabled)
  );
}
async function runAction(action: TableAction<T>, row: T) {
  if (disabled(action, row)) return;
  const id = actionKey(action, row);
  pending = [...pending, id];
  actionMessage = "";
  actionFailed = false;
  const finish=activity?.begin();
  try {
    const result = await action.onClick(row);
    if (result) {
      actionMessage = result;
      actionFailed = false;
    }
  } catch (cause) {
    actionMessage = `${action.label} for ${name(row)}: ${cause instanceof Error ? cause.message : "The action failed."}`;
    actionFailed = true;
  } finally {
    finish?.();
    pending = pending.filter((value) => value !== id);
  }
}
</script>

{#snippet detailControl(id: string, label: string, row?: T)}
  <button
    type="button"
    class="inline-detail-toggle"
    data-backend-control={row && onRowSelect?true:undefined}
    disabled={!!row && !!onRowSelect && !!activity?.busy}
    title={row && onRowSelect && activity?.busy?WAIT_FOR_DATA:undefined}
    aria-expanded={isExpanded(id)}
    aria-controls={isExpanded(id) ? detailId(id) : undefined}
    aria-label={`${isExpanded(id) ? "Collapse" : "Expand"} ${label}`}
    onclick={() => {
      if(row && onRowSelect && activity?.busy)return;
      toggleExpanded(id);
      if (row) onRowSelect?.(row);
    }}
  >
    <span class:open={isExpanded(id)}><Icon name="chevron" size={14} /></span>
  </button>
{/snippet}

{#snippet cellContent(row: T, column: TableColumn<T>)}
  {#if column.cell}
    {@render column.cell(row[column.key], row)}
  {:else}
    {column.format ? column.format(row[column.key], row) : String(row[column.key] ?? "")}
  {/if}
{/snippet}

{#snippet caret(record: unknown, explicitKey?: string, label = "row")}
  {@const id = recordKey(record, explicitKey)}
  <td class="disclosure-col">{@render detailControl(id, label)}</td>
{/snippet}
{#snippet details(record: unknown, explicitKey?: string, columns = 1)}
  {@const id = recordKey(record, explicitKey)}
  {#if isExpanded(id)}
    <tr class="detail-row" id={detailId(id)}>
      <td colspan={columns} use:fullWidthCell>
        <InlineDetails data={recordData(record)} title="Record details" />
      </td>
    </tr>
  {/if}
{/snippet}

{#if activity?.busy && !registerTable}<DataUpdating/>{/if}
{#if children}
  {@render children({ caret, details })}
{:else}
  {#if showFilterBar}
    <div class="table-filtering">
      <FilterBuilder schema={filterSchema} label="Filtering" bind:value={draft} appliedValue={applied}
        disabled={!!activity?.busy} validate={state => validateTableFilterState(state, columns)}
        onapply={state => { applied = copyFilterState(state); }}/>
    </div>
  {/if}
  {#if (showFilterBar && recordsScope === 'page') || currentFilters.conditions.length || currentFilters.trims.length}
    <p class="table-filter-scope" role="status">
      {#if currentFilters.conditions.length || currentFilters.trims.length}
        {filtered.length.toLocaleString()} of {rows.length.toLocaleString()} records{recordsScope === 'page' ? ' on this page' : ''}.
      {/if}
      {#if showFilterBar && recordsScope === 'page'}Filters apply to this page’s records.{/if}
    </p>
  {/if}
  <div class="table-wrap" data-density={density}>
    <table aria-label={label} aria-busy={sorting || activity?.busy || undefined}>
      <thead>
        <tr>
          {#if expandable}
            <th class="expander-col" class:has-row-link={!!rowHref} scope="col">
              <span class="sr-only">{rowHref ? 'Expand or open' : 'Expand'}</span>
              {#if headerSorting}<Tooltip label="How to sort this table" content={sortingHelp}/>{/if}
            </th>
          {/if}
          {#each columns as col}
            {@const sort = columnSort(col)}
            <th scope="col" class:numeric={col.numeric} aria-sort={sort ? sort.direction === 'asc' ? 'ascending' : 'descending' : undefined}>
              {#if sortable && col.sortable !== false && typeof col.key !== 'symbol'}
                <button type="button" class="sort" class:active-sort={!!sort}
                  disabled={sorting} title={sortingHelp}
                  aria-label={`Sort by ${col.label}${sort ? `, currently ${sort.direction === 'asc' ? 'ascending' : 'descending'}` : ''}`}
                  onclick={event => { void sortColumn(event, col); }}>
                  {col.label}<span class="sort-direction" aria-hidden="true">{sort ? sort.direction === 'asc' ? '↑' : '↓' : '↕'}</span>
                </button>
              {:else}{col.label}{/if}
            </th>
          {/each}
          {#if hasActions}
            <th class="table-actions-heading" scope="col">{actionsLabel}</th>
          {/if}
        </tr>
      </thead>
      <tbody>
        {#each visible as row, index (key(row))}
          {#each arrangement.groups.get(row) ?? [] as group, level (group.id)}
            {#if index === 0 || arrangement.groups.get(visible[index - 1])?.[level]?.id !== group.id}
              <tr class="group-row">
                <td colspan={columnCount}>
                  <span class="group-heading" style:padding-inline-start={`calc(${level} * var(--space-4))`}>
                    <strong>{columns.find(column => String(column.key) === group.key)?.label ?? group.key}: {groupValue(group, row)}</strong>
                    <span>{group.count.toLocaleString()} {group.count === 1 ? 'record' : 'records'}</span>
                  </span>
                </td>
              </tr>
            {/if}
          {/each}
          <tr
            class:expanded-row={expandable && isExpanded(key(row))}
            class:selected-row={selectedRowKey === key(row)}
            aria-selected={selectedRowKey !== undefined ? selectedRowKey === key(row) : undefined}
          >
            {#if expandable}
              {@const href=rowHref?.(row)}
              <td class="expander-col" class:has-row-link={!!rowHref}>
                {#if href}
                  <div class="row-leading-actions">
                    {@render detailControl(key(row), name(row), row)}
                    <a class="row-link" {href} title={rowLinkLabel}
                      aria-label={`${rowLinkLabel}: ${name(row)}`} onclick={event => event.stopPropagation()}>
                      <span class:diagonal={rowLinkIcon === 'arrow-right'}><Icon name={rowLinkIcon} size={14}/></span>
                    </a>
                  </div>
                {:else}{@render detailControl(key(row), name(row), row)}{/if}
              </td>
            {/if}
            {#each columns as col}
              <td
                class:numeric={col.numeric}
                class:mono={col.mono}
                class:service-cell={String(col.key) === "service"}
                class:trend-cell={String(col.key) === "change"}
                class:trend-negative={String(col.key) === "change" &&
                  String(row[col.key]).startsWith("+")}
              >
                {#if expandable || onRowSelect}
                  <button
                    type="button"
                    class="cell-toggle"
                    data-backend-control={onRowSelect?true:undefined}
                    disabled={!!onRowSelect && !!activity?.busy}
                    title={onRowSelect && activity?.busy?WAIT_FOR_DATA:undefined}
                    aria-expanded={expandable ? isExpanded(key(row)) : undefined}
                    aria-controls={expandable && isExpanded(key(row)) ? detailId(key(row)) : undefined}
                    onclick={() => toggle(row)}
                  >
                    {@render cellContent(row, col)}
                  </button>
                {:else}
                  {@render cellContent(row, col)}
                {/if}
              </td>
            {/each}
            {#if hasActions}
              <td class="table-actions-cell">
                <ButtonGroup
                  class="row-actions"
                  label={`${actionsLabel} for ${name(row)}`}
                  compact
                  wrap={false}
                >
                  {#if rowActions}{@render rowActions(row)}{/if}
                  {#if expandable && showDetailsAction}
                    <button
                      type="button"
                      class="row-action"
                      data-backend-control={onRowSelect?true:undefined}
                      disabled={!!onRowSelect && !!activity?.busy}
                      title={`View details for ${name(row)}`}
                      aria-label={`Details for ${name(row)}`}
                      aria-expanded={isExpanded(key(row))}
                      aria-controls={isExpanded(key(row)) ? detailId(key(row)) : undefined}
                      onclick={(event) => {
                        event.stopPropagation();
                        toggle(row);
                      }}
                    >
                      <Icon name="eye" size={12} /><span>Details</span>
                    </button>
                  {/if}
                  {#each actions.filter((action) => !action.hidden?.(row)) as action (action.id)}
                    {@const busy = pending.includes(actionKey(action, row))}
                    <button
                      type="button"
                      class="row-action"
                      data-tone={action.tone ?? "default"}
                      data-backend-control
                      class:icon-only={action.iconOnly}
                      disabled={disabled(action, row)}
                      aria-busy={busy || undefined}
                      aria-label={`${action.label} for ${name(row)}`}
                      title={activity?.busy?WAIT_FOR_DATA:`${action.label} for ${name(row)}`}
                      onclick={(event) => {
                        event.stopPropagation();
                        void runAction(action, row);
                      }}
                    >
                      {#if busy}
                        <span aria-hidden="true">…</span>
                      {:else if action.icon}
                        <Icon name={action.icon} size={12} />
                      {/if}
                      <span class:sr-only={action.iconOnly}>{action.label}</span>
                    </button>
                  {/each}
                </ButtonGroup>
              </td>
            {/if}
          </tr>
          {#if expandable && isExpanded(key(row))}
            <tr class="expanded-content" id={detailId(key(row))}>
              <td colspan={columnCount}>
                {#if detail}
                  {@render detail(row)}
                {:else}
                  <InlineDetails data={recordData(row)} title="Record details" />
                {/if}
              </td>
            </tr>
          {/if}
        {:else}
          <tr>
            <td colspan={columnCount}>{emptyLabel}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if sortError}<p class="table-sort-error" role="alert">{sortError}</p>{/if}
  {#if actionMessage}
    <p
      class="table-action-message"
      class:action-error={actionFailed}
      role={actionFailed ? "alert" : "status"}
    >
      {actionMessage}
    </p>
  {/if}
  {#if showPagination}
    <div class="pagination">
      <span
        >{ordered.length ? Math.min(page, total - 1) * pageSize + 1 : 0}-{Math.min(
          (Math.min(page, total - 1) + 1) * pageSize,
          ordered.length,
        )}
        of {ordered.length}</span
      >
      {#if total > 1}
        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 0}
          onclick={() => page--}
        >
          ‹
        </button>
        {#each Array.from({ length: total }, (_, i) => i) as index}
          <button
            type="button"
            class:current={page === index}
            aria-label={`Page ${index + 1}`}
            aria-current={page === index ? "page" : undefined}
            onclick={() => (page = index)}
          >
            {index + 1}
          </button>
        {/each}
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= total - 1}
          onclick={() => page++}
        >
          ›
        </button>
      {/if}
    </div>
  {/if}
{/if}

<style>
  .sort {display:inline-flex;align-items:center;gap:var(--space-1);cursor:pointer;}
  .sort:disabled {cursor:wait;}
  .sort-direction {color:var(--muted);}
  .active-sort .sort-direction {color:var(--link);}
  .table-sort-error {margin:var(--space-3) 0;color:var(--danger);font-size:var(--font-size-ui);}
  .table-filtering {margin-bottom:var(--space-3);}
  .table-filter-scope {margin:0 0 var(--space-3);color:var(--muted);font-size:var(--font-size-ui);}
  .group-row > td {background:var(--surface-sunken);}
  .group-heading {display:flex;align-items:center;gap:var(--space-3);font-size:var(--font-size-ui);}
  .group-heading > span {color:var(--muted);font-size:var(--font-size-meta);}
  .selected-row {
    background: var(--selected);
  }
  .expander-col.has-row-link {width:70px;}
  .row-leading-actions {display:flex;align-items:center;gap:4px;width:max-content;}
  .row-link {text-decoration:none;}
  .row-link span {display:flex;}
  .row-link span.diagonal {transform:rotate(-45deg);}
  .inline-detail-toggle, .row-link {
    display: inline-grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
  }
  .inline-detail-toggle:hover, .row-link:hover {
    background: var(--table-hover);
  }
  .inline-detail-toggle:focus-visible, .row-link:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .inline-detail-toggle span {
    display: flex;
  }
  .inline-detail-toggle span.open {
    transform: rotate(90deg);
  }
  .table-actions-heading {
    text-align: right;
  }
  .table-actions-cell {
    width: 1%;
  }
  .table-actions-cell :global(.row-actions) {
    width: max-content;
    min-width: 100%;
  }
  .table-action-message {
    margin: var(--space-2) 0 0;
    padding: 0 var(--space-4);
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  .table-action-message.action-error {
    color: var(--danger);
  }
</style>
