<script lang="ts">
  import MetricChartPlot from './MetricChartPlot.svelte';
  import DataTable from './DataTable.svelte';
  import Tabs from './Tabs.svelte';
  import { useDateFormatting } from '../date-format-context';
  import { formatMetricChartValue, metricChartSummary, METRIC_CHART_AGGREGATIONS, type MetricChartConfig, type MetricChartModel } from '../metric-chart';
  import type { TableColumn } from '../types';
  let { model, value = $bindable<MetricChartConfig>(), title = 'Metric chart', source = 'Telemetry metrics', loading = false, error = '', showTitle = true }: {
    model: MetricChartModel; value: MetricChartConfig; title?: string; source?: string; loading?: boolean; error?: string; showTitle?: boolean;
  } = $props();
  const dates = useDateFormatting();
  let view = $state('chart');
  let page = $state(0), pageSize = $state(4);
  let preview = $state<HTMLDivElement>();
  let tableViewport = $state<HTMLDivElement>();
  $effect(() => {
    if (!preview) return;
    const root = preview;
    const panelHeader = root.closest('section.panel, section.sub-panel')?.querySelector<HTMLElement>(':scope > header');
    if (!panelHeader) return;
    function matchHeader() {
      const height = panelHeader!.getBoundingClientRect().height;
      if (height > 0) root.style.setProperty('--metric-panel-header-height',`${height}px`);
    }
    matchHeader();
    const observer = new ResizeObserver(matchHeader);
    observer.observe(panelHeader);
    return () => observer.disconnect();
  });
  const tableView = $derived(value.chartType === 'table' || view === 'data' && value.chartType !== 'stat');
  const visible = $derived(model.series.filter(series => !value.hiddenSeries.includes(series.id)));
  const rows = $derived(visible.flatMap(series => series.points.map(point => ({
    id:JSON.stringify([series.id,point.timestamp]), timestamp:point.timestamp, series:series.label, value:point.value,
    unit:series.unitKnown === false ? 'Unknown' : series.unit, samples:point.samples,
  }))));
  const pageCount = $derived(Math.max(1,Math.ceil(rows.length/pageSize)));
  const currentPage = $derived(Math.min(page,pageCount-1));
  const pageRows = $derived(rows.slice(currentPage*pageSize,(currentPage+1)*pageSize));
  $effect(() => { page = Math.min(page,pageCount-1); });
  $effect(() => {
    if (!tableViewport) return;
    // Reobserve the current page's first row when pagination or visibility changes.
    pageRows;
    const viewport = tableViewport;
    const tableWrap = viewport.querySelector<HTMLElement>('.table-wrap');
    const header = viewport.querySelector('thead');
    const row = viewport.querySelector('tbody tr');
    function fitRows() {
      const headerHeight = header?.getBoundingClientRect().height ?? 0;
      const rowHeight = row?.getBoundingClientRect().height ?? 0;
      if (!viewport.clientHeight || !headerHeight || !rowHeight) return;
      const availableHeight = tableWrap?.clientHeight || viewport.clientHeight-2;
      const next = Math.max(1,Math.floor((availableHeight-headerHeight)/rowHeight));
      if (pageSize !== next) {
        const firstRow = currentPage*pageSize;
        pageSize = next;
        page = Math.floor(firstRow/next);
      }
    }
    fitRows();
    const observer = new ResizeObserver(fitRows);
    observer.observe(viewport);
    if (tableWrap) observer.observe(tableWrap);
    if (header) observer.observe(header);
    if (row) observer.observe(row);
    return () => observer.disconnect();
  });
  type Row = (typeof rows)[number];
  const columns = $derived<TableColumn<Row>[]>([
    {key:'timestamp',label:'Bucket start',format:value => dates.fmtTime(Number(value))},
    {key:'series',label:'Series'},
    {key:'value',label:'Value',cell:measurement},
    {key:'unit',label:'Unit'}, {key:'samples',label:'Source observations'},
  ]);
  function toggle(id: string) {
    value = { ...value, hiddenSeries: value.hiddenSeries.includes(id) ? value.hiddenSeries.filter(key => key !== id) : [...value.hiddenSeries,id] };
  }
</script>

{#snippet measurement(_value:Row[keyof Row],row:Row)}{formatMetricChartValue(row.value,'',value.precision)}{/snippet}

<div class="metric-chart-preview" bind:this={preview} aria-busy={loading}>
  <div class="preview-heading"><div>{#if showTitle}<h4 title={title || 'Metric chart'}>{title || 'Metric chart'}</h4>{/if}<p title={`${METRIC_CHART_AGGREGATIONS.find(option => option.value === value.aggregation)?.label} · ${model.intervalSeconds}s buckets · ${model.series.length} of ${model.totalSeries} series`}>{METRIC_CHART_AGGREGATIONS.find(option => option.value === value.aggregation)?.label} · {model.intervalSeconds}s buckets · {model.series.length} of {model.totalSeries} series</p></div>
    {#if !['table','stat'].includes(value.chartType)}
      <Tabs tabs={[{id:'chart',label:'Chart'},{id:'data',label:'Data table'}]} bind:value={view} label="Metric preview view"/>
    {/if}
  </div>
  {#if loading}<p class="notice" role="status">Refreshing metric observations…</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>
  {:else if !model.series.length}<div class="empty" role="status">No observations match this selection. Adjust the metric, filters, or bounds.</div>
  {:else}
    <div class="legend" role="group" aria-label="Chart series">
      {#each model.series as series (series.id)}
        <div class="legend-entry" class:muted={value.hiddenSeries.includes(series.id)}>
          <button type="button" class="legend-toggle" aria-pressed={!value.hiddenSeries.includes(series.id)} title={`${value.hiddenSeries.includes(series.id) ? 'Show' : 'Hide'} ${series.label}`} onclick={() => toggle(series.id)}>
            <span class="swatch" style:background={series.color}></span><span class="legend-label">{series.label}</span>
            <span class="legend-value">{formatMetricChartValue(metricChartSummary(series,value.summary),series.unit,value.precision)}</span>
          </button>
          <button type="button" class="isolate" aria-label={`Show only ${series.label}`} onclick={() => value = { ...value, hiddenSeries:model.series.filter(entry => entry.id !== series.id).map(entry => entry.id) }}>Only</button>
        </div>
      {/each}
      {#if value.hiddenSeries.some(id => model.series.some(series => series.id === id))}<button type="button" onclick={() => value = {...value,hiddenSeries:[]}}>Show all</button>{/if}
    </div>
    {#if !visible.length}<div class="empty" role="status">All series are hidden. Select a legend item or Show all.</div>
    {:else if value.chartType === 'stat'}
      <div class="values">{#each visible as series (series.id)}<div class="stat"><span>{series.label}</span><strong>{formatMetricChartValue(metricChartSummary(series,value.summary),series.unit,value.precision)}</strong><small>{value.summary} of displayed buckets</small></div>{/each}</div>
    {:else}
      <div class="visualization">
        {#if value.chartType === 'table'}<div class="table-sizing" aria-hidden="true"></div>
        {:else}
          <!-- Retain the plot's responsive height and zoom while its table is visible. -->
          <div class="plot-frame" class:concealed={tableView} aria-hidden={tableView} inert={tableView}>
            <MetricChartPlot {model} config={value} series={visible} label={title || 'Metric chart'}/>
          </div>
        {/if}
        {#if tableView}
          <div class="table-frame">
            <div class="table-viewport" bind:this={tableViewport}>
              <DataTable rows={pageRows} {columns} rowKey={row => row.id} label="Metric chart bucket data" expandable={false} sortable={false} showFiltering={false} showPagination={false}/>
            </div>
            <nav class="table-pagination" aria-label="Metric data pages">
              <span class="row-count">{rows.length ? currentPage*pageSize+1 : 0}–{Math.min((currentPage+1)*pageSize,rows.length)} of {rows.length}</span>
              <div class="page-controls">
                <button type="button" aria-label="First page" disabled={currentPage === 0} onclick={() => page=0}>«</button>
                <button type="button" aria-label="Previous page" disabled={currentPage === 0} onclick={() => page=currentPage-1}>‹</button>
                <span role="status">Page {currentPage+1} of {pageCount}</span>
                <button type="button" aria-label="Next page" disabled={currentPage === pageCount-1} onclick={() => page=currentPage+1}>›</button>
                <button type="button" aria-label="Last page" disabled={currentPage === pageCount-1} onclick={() => page=pageCount-1}>»</button>
              </div>
            </nav>
          </div>
        {/if}
      </div>
    {/if}
  {/if}
  <div class="query-summary" aria-label="Chart result summary">
    <span>{model.matchingObservations.toLocaleString()} matching observations</span>
    {#if model.trimmedObservations}<span>{model.trimmedObservations.toLocaleString()} observations excluded by bounds</span>{/if}
    {#if model.trimmedBuckets}<span>{model.trimmedBuckets.toLocaleString()} buckets excluded by bounds</span>{/if}
    {#if model.limitedSeries}<span>{model.limitedSeries} series excluded by ranking limit</span>{/if}
    <span>Grouped by {value.groupBy.length ? value.groupBy.join(', ') : 'metric'}</span>
  </div>
  {#each model.warnings as warning}<p class="notice" role="status">{warning}</p>{/each}
  <p class="caption">Source: {source} · {dates.fmtTime(model.from)} – {dates.fmtTime(model.to)} · {dates.timezone}</p>
</div>

<style>
  .metric-chart-preview {--metric-panel-header-height:calc(var(--line-height-card-title) + var(--card-padding-block)*2 + 1px);display:grid;gap:16px;min-width:0;}
  .preview-heading {display:flex;justify-content:space-between;align-items:center;gap:12px;height:var(--metric-panel-header-height);box-sizing:border-box;}
  .preview-heading > div {flex:1;min-width:0;}
  .preview-heading > :global(.cx-tabs) {flex-shrink:0;}
  .preview-heading :is(h4,p) {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  h4 {margin:0;color:var(--ink);font-size:var(--font-size-ui);font-weight:var(--font-weight-label);}
  p {margin:5px 0 0;color:var(--muted);font-size:var(--font-size-meta);}
  .legend {display:flex;flex-wrap:wrap;align-items:center;gap:6px;}
  .legend-entry {display:flex;align-items:center;max-width:100%;border:1px solid var(--line);border-radius:var(--control-radius);}
  .legend-toggle {display:flex;align-items:center;gap:7px;min-width:0;min-height:30px;padding:4px 8px;border:0;background:transparent;font-size:var(--font-size-meta);}
  .legend-label {min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:300px;}
  .legend-value {font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--muted);}
  .swatch {width:8px;height:8px;flex-shrink:0;border-radius:50%;}
  .muted .legend-toggle {opacity:.45;}
  .isolate {min-height:30px;padding:4px 7px;border:0;border-left:1px solid var(--line);border-radius:0;background:transparent;font-size:var(--font-size-meta);color:var(--muted);}
  .query-summary {display:flex;flex-wrap:wrap;gap:6px 18px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:var(--font-size-meta);}
  .notice {padding:8px 10px;background:var(--surface-raised);border-radius:var(--control-radius);}
  .error {color:var(--theme-danger);}
  .empty {padding:40px 20px;text-align:center;color:var(--muted);font-size:var(--font-size-ui);}
  .values {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:20px;}
  .stat {display:grid;gap:8px;padding:12px 0;min-width:0;}
  .stat span,.stat small {color:var(--muted);font-size:var(--font-size-meta);overflow-wrap:anywhere;}
  .stat strong {color:var(--ink);font-size:24px;font-weight:var(--font-weight-label);font-variant-numeric:tabular-nums;}
  .caption {margin:0;}
  .visualization {position:relative;min-width:0;}
  .concealed {visibility:hidden;}
  .table-sizing {height:350px;}
  .table-frame {position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:var(--space-2);min-width:0;}
  .table-viewport {min-width:0;min-height:0;}
  .table-viewport > :global(.table-wrap) {height:100%;box-sizing:border-box;}
  .table-viewport :global(thead tr) {height:var(--metric-panel-header-height);}
  .table-viewport :global(thead th) {height:var(--metric-panel-header-height);padding-block:0;white-space:nowrap;vertical-align:middle;}
  .table-pagination,.page-controls {display:flex;align-items:center;gap:var(--space-2);}
  .table-pagination {justify-content:space-between;flex-wrap:wrap;font-size:var(--font-size-meta);color:var(--muted);}
  .page-controls {margin-inline-start:auto;max-width:100%;min-width:0;flex-wrap:wrap;justify-content:flex-end;}
  .page-controls span {white-space:nowrap;font-variant-numeric:tabular-nums;}
  .page-controls button {min-width:var(--control-height);}
  @media(max-width:640px) {.legend-label {max-width:150px;}}
</style>
