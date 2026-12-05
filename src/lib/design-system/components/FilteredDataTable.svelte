<script lang="ts" generics="T extends object">
  import type { Snippet } from 'svelte';
  import type { TableColumn } from '../types';
  import type { FilterSort } from '../filter-state';
  import DataTable from './DataTable.svelte';

  let {
    rows = [], columns = [], label = 'Records', emptyLabel = 'No matching data',
    rowKey, rowLabel, pageSize = 10, showPagination = true, expandable = true,
    detail, rowActions, sortable = true, groupable = false, serverSort, onServerSort,
    showFiltering = true, density = 'comfortable',
  }: {
    rows?: T[];
    columns?: TableColumn<T>[];
    label?: string;
    emptyLabel?: string;
    rowKey?: (row: T) => string;
    rowLabel?: (row: T) => string;
    pageSize?: number;
    density?: 'comfortable' | 'compact';
    showPagination?: boolean;
    showFiltering?: boolean;
    expandable?: boolean;
    sortable?: boolean;
    groupable?: boolean;
    serverSort?: FilterSort;
    onServerSort?: (sort: FilterSort) => void | Promise<void>;
    detail?: Snippet<[T]>;
    rowActions?: Snippet<[T]>;
  } = $props();
</script>

<DataTable {rows} {columns} {label} {emptyLabel} {rowKey} {rowLabel} {pageSize}
  {density} {showPagination} {showFiltering} {expandable} {detail} {rowActions} {sortable} {groupable} {serverSort} {onServerSort}/>
