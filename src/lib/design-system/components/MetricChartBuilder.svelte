<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import Panel from './Panel.svelte';
  import Modal from './Modal.svelte';
  import Tabs from './Tabs.svelte';
  import SubPanel from './SubPanel.svelte';
  import TextField from './TextField.svelte';
  import SelectField from './SelectField.svelte';
  import Combobox from './Combobox.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import FilterInput from './FilterInput.svelte';
  import FilterList from './FilterList.svelte';
  import FilterSelect from './FilterSelect.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import MetricSelector from './MetricSelector.svelte';
  import MetricAggregationControls from './MetricAggregationControls.svelte';
  import MetricSeriesControls from './MetricSeriesControls.svelte';
  import MetricTrimControls from './MetricTrimControls.svelte';
  import MetricAxisControls from './MetricAxisControls.svelte';
  import MetricFormulaControls from './MetricFormulaControls.svelte';
  import MetricChartPreview from './MetricChartPreview.svelte';
  import MetricVisualizationPicker from './MetricVisualizationPicker.svelte';
  import type { MetricChartSnapshot } from '../metric-dashboard';
  import { addFilterCondition, groupFilterConditions, type FilterProperty } from '../filter-state';
  import { createMetricChartConfig, copyMetricChartConfig, parseMetricChartConfig, metricChartConfigErrors,
    prepareMetricChart, metricChartCsv, metricChartFormulaInputs, metricChartRelativeRange, metricChartTimeBounds, METRIC_CHART_TIME_RANGES,
    type MetricChartTimeRange, type MetricChartConfig, type MetricChartDataset, type MetricChartModel } from '../metric-chart';
  import { useRequestActivity } from '../request-activity.svelte.js';
  let { dataset, initialMetric = '', initialConfig = '', initialTitle = 'Metric chart', storageKey,
    scopeSelector, loading = false, onrefresh, onapply, onaddtodashboard, dashboardActionLabel = 'Add to dashboard', presentation = 'page', oncancel }: {
    dataset: MetricChartDataset; initialMetric?: string; initialConfig?: string; initialTitle?: string; storageKey?: string;
    scopeSelector?: Snippet; loading?: boolean; onrefresh?: () => void | Promise<void>;
    onapply?: (config: MetricChartConfig) => void | Promise<void>;
    onaddtodashboard?: (chart: MetricChartSnapshot) => void | Promise<void>;
    dashboardActionLabel?: string;
    presentation?: 'page' | 'modal';
    oncancel?: () => void;
  } = $props();
  const editorId = $props.id();
  const editorTabs = [
    {id:'general',label:'General'}, {id:'filter',label:'Filter'}, {id:'group-sort',label:'Group & Sort'},
    {id:'trim',label:'Trim'}, {id:'chart-axes',label:'Chart Axes'}, {id:'formula',label:'Formula'}, {id:'preview',label:'Preview'},
  ];
  let modalOpen = $state(true), modalClosing = $state(false), editorTab = $state('general');
  function cancelModal() {
    if (blocked || modalClosing) return;
    modalClosing = true; modalOpen = false; oncancel?.();
  }
  function modalDismissed() {
    if (modalClosing) return;
    modalClosing = true; oncancel?.();
  }
  const activity = useRequestActivity();
  function startingConfig() {
    try { if (initialConfig) return parseMetricChartConfig(initialConfig,dataset); } catch { /* Surface restore errors after mounting. */ }
    return createMetricChartConfig(dataset,initialMetric);
  }
  let draft = $state(startingConfig()), applied = $state(startingConfig());
  let title = $state(untrack(() => initialTitle)), appliedTitle = $state(untrack(() => initialTitle));
  let mounted = $state(false), restoredKey = $state(''), saved = $state(false);
  let feedback = $state(''), shareLink = $state(''), refreshing = $state(false), applying = $state(false);
  let refreshInterval = $state('0'), filterValid = $state(true), filterPending = $state(false), filterVersion = $state(0);
  let promoting = $state(false);
  const blocked = $derived(loading || refreshing || applying || promoting || !!activity?.busy);
  const errors = $derived(metricChartConfigErrors(draft,dataset));
  const dirty = $derived(JSON.stringify(draft) !== JSON.stringify(applied) || title !== appliedTitle);
  const initialMetricMissing = $derived(!!initialMetric && !draft.metrics.length && !dataset.metrics.some(metric => metric.name === initialMetric));
  const model = $derived<MetricChartModel>(errors.length ? {
    series:[], intervalSeconds:draft.intervalSeconds || 60, from:dataset.from, to:dataset.to,
    matchingObservations:0, trimmedObservations:0, trimmedBuckets:0, totalSeries:0, limitedSeries:0, warnings:[...(dataset.warnings ?? [])],
  } : prepareMetricChart(dataset,draft));
  const properties = $derived<FilterProperty[]>(dataset.dimensions.map(dimension => ({...dimension,
    options:[...new Set(dataset.observations.flatMap(observation => observation.attributes[dimension.key] === undefined ? [] : [observation.attributes[dimension.key]]))]
      .sort().slice(0,100).map(value => ({value,label:value || '(empty)'})),
  })));
  const filterGroups = $derived(groupFilterConditions(draft.conditions));
  const filterPills = $derived(filterGroups.map(group => ({key:group.id,label:dataset.dimensions.find(dimension => dimension.key === group.key)?.label ?? group.key,
    value:group.values.map(String).join(' OR '), values:group.values.map(String), operator:group.operator})));
  function clearFilterDraft() { filterValid = true; filterPending = false; filterVersion++; }
  function restoredMetricNotice(serialized: string): string {
    const raw = JSON.parse(serialized);
    return Array.isArray(raw?.metrics) && raw.metrics.some((name: unknown) => typeof name === 'string' && !dataset.metrics.some(metric => metric.name === name))
      ? 'Some saved metrics are unavailable in this result. Adjust the scope or open those metrics from Metrics before restoring the view.' : '';
  }
  onMount(() => { mounted = true; });
  $effect(() => {
    if (!mounted) return;
    const key = JSON.stringify([storageKey,initialMetric,initialConfig,initialTitle]);
    if (key === restoredKey) return;
    restoredKey = key;
    untrack(() => {
      feedback = ''; shareLink = ''; saved = false;
      let config = createMetricChartConfig(dataset,initialMetric), name = initialTitle.slice(0,100);
      try {
        if (initialConfig) { config = parseMetricChartConfig(initialConfig,dataset); feedback = restoredMetricNotice(initialConfig); }
        if (storageKey) {
          const stored = localStorage.getItem(storageKey);
          saved = !!stored;
          if (stored && !initialConfig && !initialMetric) {
            const view = JSON.parse(stored);
            const serialized = JSON.stringify(view.config);
            config = parseMetricChartConfig(serialized,dataset); feedback = restoredMetricNotice(serialized);
            if (typeof view.title === 'string') name = view.title.slice(0,100);
          }
        }
      } catch (error) { feedback = error instanceof Error ? error.message : 'The saved chart could not be restored.'; }
      draft = config; applied = copyMetricChartConfig(config); title = name; appliedTitle = name; clearFilterDraft();
    });
  });
  $effect(() => {
    const seconds = Number(refreshInterval);
    if (!mounted || !seconds || !onrefresh) return;
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); },seconds*1000);
    return () => window.clearInterval(timer);
  });
  async function refresh() {
    if (blocked || !onrefresh) return;
    refreshing = true;
    try { await onrefresh(); feedback = 'Metric observations refreshed.'; }
    catch (error) { feedback = error instanceof Error ? error.message : 'Metrics could not be refreshed. Try again.'; }
    finally { refreshing = false; }
  }
  async function apply() {
    if (blocked || errors.length || !filterValid || filterPending) return false;
    applying = true;
    try {
      const next = copyMetricChartConfig(draft), name = title;
      await onapply?.(next);
      applied = next; appliedTitle = name; feedback = 'Chart settings applied.';
      return true;
    } catch (error) { feedback = error instanceof Error ? error.message : 'The chart could not be applied.'; return false; }
    finally { applying = false; }
  }
  async function save() {
    if (!storageKey || !await apply()) return;
    try {
      localStorage.setItem(storageKey,JSON.stringify({title:appliedTitle,config:applied}));
      saved = true; feedback = 'Chart view saved in this browser.';
    } catch { feedback = 'This browser could not save the chart. You can still copy its link or export the data.'; }
  }
  async function addToDashboard() {
    if (blocked || !onaddtodashboard || !title.trim() || errors.length || filterPending || !filterValid) return;
    if (dirty && !await apply()) return;
    promoting = true;
    if (presentation === 'modal') modalClosing = true;
    try {
      await onaddtodashboard({title:appliedTitle.trim(),config:copyMetricChartConfig(applied),...metricChartTimeBounds(dataset,applied),source:dataset.source});
      if (presentation === 'modal') { modalClosing = true; modalOpen = false; }
      feedback = 'Chart added to the dashboard draft.';
    } catch (error) {
      if (presentation === 'modal') modalClosing = false;
      feedback = error instanceof Error ? error.message : 'The chart could not be added. Try again.';
    }
    finally { promoting = false; }
  }
  function restore() {
    if (!storageKey || blocked) return;
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) { saved = false; feedback = 'No saved chart view is available.'; return; }
      const view = JSON.parse(stored);
      const serialized = JSON.stringify(view.config);
      draft = parseMetricChartConfig(serialized,dataset);
      title = typeof view.title === 'string' ? view.title.slice(0,100) : 'Metric chart'; clearFilterDraft();
      feedback = restoredMetricNotice(serialized) || 'Saved view restored to the preview.';
    } catch (error) { feedback = error instanceof Error ? error.message : 'The saved chart could not be restored.'; }
  }
  function reset() { draft = createMetricChartConfig(dataset,initialMetric); title = initialTitle.slice(0,100); clearFilterDraft(); feedback = 'Default settings restored to the preview.'; shareLink = ''; }
  function chooseMetrics(names: string[]) {
    const previous = new Set(applied.metrics), axes = {...draft.metricAxes};
    const occupied = new Map<string,string>();
    for (const name of names) {
      const metric = dataset.metrics.find(metric => metric.name === name);
      if (!metric) continue;
      const unit = draft.aggregation === 'count' ? 'samples' : draft.transform === 'rate' ? `${metric.unit || 'count'}/s` : metric.unit;
      let side = axes[name] ?? 'left';
      if (occupied.has(side) && occupied.get(side) !== unit && !previous.has(name)) {
        const other = side === 'left' ? 'right' : 'left';
        if (!occupied.has(other) || occupied.get(other) === unit) side = other;
      }
      axes[name] = side; occupied.set(side,unit);
    }
    const formula = draft.formula.enabled && draft.formula.inputs === undefined
      ? {...draft.formula,inputs:metricChartFormulaInputs(draft).map(input => ({...input}))} : draft.formula;
    draft = {...draft,metrics:names,metricAxes:axes,formula};
  }
  async function share() {
    if (errors.length || filterPending || !filterValid) return;
    const url = new URL(window.location.href);
    url.searchParams.set('metric_chart',JSON.stringify(draft)); url.searchParams.set('metric_chart_name',title);
    try { await navigator.clipboard.writeText(url.href); feedback = 'Chart link copied with the current page scope and settings.'; shareLink = ''; }
    catch { shareLink = url.href; feedback = 'Copy the chart link below.'; }
  }
  function exportData() {
    const visible = model.series.filter(series => !draft.hiddenSeries.includes(series.id));
    if (!visible.length || errors.length) return;
    const url = URL.createObjectURL(new Blob([metricChartCsv(visible)],{type:'text/csv;charset=utf-8;'}));
    const link = document.createElement('a'); link.href = url;
    link.download = `${title.trim().replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,80) || 'metrics'}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),1000);
    feedback = 'Exported the visible series with their displayed bucket values.';
  }
</script>

{#snippet generalContent()}
    <div class="builder-fields">
      <div class="chart-heading"><TextField label="Chart name" bind:value={title} maxlength={100} disabled={blocked}/>
        <SelectField label="Time range" value={draft.timeRange ?? metricChartRelativeRange(dataset) ?? ''} options={METRIC_CHART_TIME_RANGES}
          placeholder="Choose a relative range" hint="Relative to the end of the loaded time range." hintDisplay="tooltip" disabled={blocked}
          onchange={timeRange => draft = {...draft,timeRange:timeRange as MetricChartTimeRange}}/>
        {#if scopeSelector}<div class="scope-selector">{@render scopeSelector()}</div>{/if}
      </div>
      <MetricSelector metrics={dataset.metrics} value={draft.metrics} onchange={chooseMetrics} disabled={blocked} showFormulaReferences={draft.formula.inputs === undefined}/>
      <MetricAggregationControls metrics={dataset.metrics} bind:value={draft} disabled={blocked}/>
      <MetricVisualizationPicker value={draft.chartType} disabled={blocked}
        onchange={chartType => draft = {...draft,chartType,xAxis:['line','area','stacked'].includes(chartType) ? 'time' : draft.xAxis}}/>
    </div>
{/snippet}

{#snippet filterContent()}
    <div class="filter-fields">
            {#key filterVersion}
              <FilterInput {properties} disabled={blocked} onvaliditychange={valid => filterValid = valid} onpendingchange={pending => filterPending = pending}
                onadd={condition => { draft = { ...draft, conditions:addFilterCondition(draft.conditions,condition) }; }}/>
            {/key}
            <div class="known-filters">{#each properties as property (property.key)}<FilterSelect {property} conditions={draft.conditions} disabled={blocked}
              onchange={conditions => draft = { ...draft, conditions }}/>{/each}</div>
            <FilterList filters={filterPills} label="Observation filters" emptyLabel="All observations in the page scope"
              onRemove={key => {if(blocked)return;const group=filterGroups.find(group => group.id === key);if(group)draft={...draft,conditions:draft.conditions.filter(condition => !(condition.key === group.key && condition.operator === group.operator && group.values.includes(condition.value)))}}}
              onClear={() => {if(!blocked)draft={...draft,conditions:[]}}}/>
    </div>
{/snippet}

{#snippet groupSortContent()}<MetricSeriesControls bind:value={draft} dimensions={dataset.dimensions} disabled={blocked}/>{/snippet}
{#snippet trimContent()}<MetricTrimControls bind:value={draft} metrics={dataset.metrics} disabled={blocked}/>{/snippet}
{#snippet axesContent()}<MetricAxisControls bind:value={draft} metrics={dataset.metrics} disabled={blocked}/>{/snippet}
{#snippet formulaContent()}<MetricFormulaControls bind:value={draft} metrics={dataset.metrics} disabled={blocked}/>{/snippet}

{#snippet criteria()}
    <div class="builder-fields">
      {@render generalContent()}
      <SubPanel title="Advanced settings" collapsible expanded={false}>
       <div class="advanced-controls">
        <SubPanel title="Filter observations" collapsible expanded={false}>{@render filterContent()}</SubPanel>
        <SubPanel title="Group, sort, and limit series" collapsible expanded={false}>{@render groupSortContent()}</SubPanel>
        <SubPanel title="Trim observations and buckets" collapsible expanded={false}>{@render trimContent()}</SubPanel>
        <SubPanel title="Chart type and axes" collapsible expanded={false}>{@render axesContent()}</SubPanel>
        <SubPanel title="Formula" collapsible expanded={false}>{@render formulaContent()}</SubPanel>
       </div>
      </SubPanel>
    </div>
{/snippet}

{#snippet notices()}
  {#if filterPending}<p class="feedback" role="status">{presentation === 'modal' ? 'Finish the pending filter on the Filter tab before saving.' : 'Press Enter to add the filter before applying, saving, or sharing.'}</p>{/if}
  {#if initialMetricMissing}<p class="feedback" role="status">The requested metric is unavailable in this result. Choose another metric or adjust the scope.</p>{/if}
  {#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
  {#if shareLink}<TextField label="Chart link" value={shareLink} readonly copyable/>{/if}
{/snippet}

{#snippet previewContent()}
  <MetricChartPreview {model} bind:value={draft} {title} source={dataset.source} loading={loading || refreshing} error={errors.join(' ')} showTitle={presentation !== 'modal'}/>
{/snippet}

<div class="metric-chart-builder">
  {#if presentation === 'modal'}
    <Modal bind:open={modalOpen} title={title.trim() || initialTitle || 'Untitled widget'} size="wide" showCloseAction={false} dismissible={!blocked} onclose={modalDismissed}>
      {#snippet navigation()}
        <Tabs tabs={editorTabs} bind:value={editorTab} idPrefix={editorId} label="Widget editor" externalPanels/>
      {/snippet}
      <div class="widget-editor">
        {#each editorTabs as tab (tab.id)}
          <div id={`${editorId}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${editorId}-tab-${tab.id}`} hidden={editorTab !== tab.id}>
            {#if tab.id === 'general'}{@render generalContent()}
            {:else if tab.id === 'filter'}{@render filterContent()}
            {:else if tab.id === 'group-sort'}{@render groupSortContent()}
            {:else if tab.id === 'trim'}{@render trimContent()}
            {:else if tab.id === 'chart-axes'}{@render axesContent()}
            {:else if tab.id === 'formula'}{@render formulaContent()}
            {:else if tab.id === 'preview'}{@render previewContent()}{/if}
          </div>
        {/each}
        {#if errors.length && editorTab !== 'preview'}<p class="feedback" role="alert">{errors.join(' ')}</p>{/if}
        {@render notices()}
      </div>
      {#snippet actions()}
        <button type="button" class="btn-secondary" disabled={blocked} onclick={cancelModal}>Cancel</button>
        <button type="button" class="primary-action" disabled={blocked || !onaddtodashboard || !title.trim() || !!errors.length || !filterValid || filterPending} onclick={() => void addToDashboard()}>{applying || promoting ? 'Saving…' : 'Save'}</button>
      {/snippet}
    </Modal>
  {:else}

  <Panel title="Chart builder" subtitle="Select metrics and transform their observations. The preview updates as you edit; Apply keeps the current settings, and Save view stores them in this browser.">
    {#snippet actions()}
      <span role="status"><StatusBadge label={dirty ? 'Previewing changes' : 'Settings applied'} tone={dirty ? 'warning' : 'good'}/></span>
      {#if onrefresh}
        <Combobox label="Auto refresh" showLabel={false} value={refreshInterval} disabled={loading || applying}
          options={[{value:'0',label:'Refresh paused'},{value:'30',label:'Every 30 seconds'},{value:'60',label:'Every minute'},{value:'300',label:'Every 5 minutes'}]}
          onchange={value => refreshInterval = value}/>
        <button type="button" onclick={() => void refresh()} disabled={blocked}>{refreshing ? 'Refreshing…' : 'Refresh'}</button>
      {/if}
    {/snippet}
    {@render criteria()}
    {#snippet footer()}
      {#if onaddtodashboard}<button type="button" class="primary-action" disabled={blocked || !title.trim() || !!errors.length || !filterValid || filterPending} onclick={() => void addToDashboard()}>{promoting ? 'Adding…' : dashboardActionLabel}</button>{/if}
      <button type="button" class="primary-action" disabled={blocked || !!errors.length || !dirty || !filterValid || filterPending} onclick={() => void apply()}>{applying ? 'Applying…' : 'Apply'}</button>
      <button type="button" disabled={blocked || !dirty && !filterPending} onclick={() => {draft=copyMetricChartConfig(applied);title=appliedTitle;clearFilterDraft();feedback='Preview changes discarded.';}}>Discard changes</button>
      <button type="button" disabled={blocked} onclick={reset}>Reset</button>
      {#if storageKey}<button type="button" disabled={blocked || !!errors.length || !filterValid || filterPending} onclick={() => void save()}>Save view</button>
        <button type="button" disabled={blocked || !saved} onclick={restore}>Restore saved</button>{/if}
      <button type="button" disabled={blocked || !!errors.length || !filterValid || filterPending} onclick={() => void share()}>Copy link</button>
      <button type="button" disabled={blocked || !!errors.length || !model.series.some(series => !draft.hiddenSeries.includes(series.id)) || filterPending} onclick={exportData}>Export CSV</button>
    {/snippet}
  </Panel>
  {@render notices()}
  <Panel title="Preview" subtitle="The chart, data table, and CSV use the same filtered and aggregated observations. Legend visibility applies to all three views.">
    {@render previewContent()}
  </Panel>
  {/if}
</div>

<style>
  .metric-chart-builder {display:grid;gap:var(--layout-gap,16px);min-width:0;}
  .widget-editor {display:grid;gap:var(--space-4);min-width:0;}
  .widget-editor > [role="tabpanel"] {min-width:0;}
  .widget-editor > [role="tabpanel"][hidden] {display:none;}
  .builder-fields,.filter-fields {display:grid;gap:16px;min-width:0;}
  .chart-heading {display:flex;flex-wrap:wrap;align-items:end;gap:16px;}
  .chart-heading > :global(.form-field) {flex:1 1 260px;max-width:480px;}
  .scope-selector {margin-left:auto;}
  .advanced-controls {display:grid;gap:8px;}
  .known-filters {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;}
  .feedback {margin:0;padding:0 2px;color:var(--muted);font-size:var(--font-size-meta);}
</style>
