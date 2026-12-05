<script lang="ts">
  import SearchInput from './SearchInput.svelte';
  import SelectField from './SelectField.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import MetricMetadata from './MetricMetadata.svelte';
  import type { MetricCatalogEntry } from '../metric-explorer';

  let { metrics, value = $bindable(''), loading = false, error = '', partial = false,
    disabled = false, onselect }: {
    /** The host supplies descriptors for the authorized scope, not measurement samples. */
    metrics: MetricCatalogEntry[];
    value?: string;
    loading?: boolean;
    error?: string;
    partial?: boolean;
    disabled?: boolean;
    onselect?: (name: string) => void;
  } = $props();
  let query = $state('');
  let type = $state('');
  let prefix = $state('');
  let unit = $state('');
  let active = $state('');
  let shown = $state(50);
  const family = (name: string) => name.split(/[._]/)[0];
  const unitKey = (metric: MetricCatalogEntry) => metric.unitKnown === false ? 'unknown' : `unit:${metric.unit}`;
  const prefixes = $derived([{value:'',label:'All naming families'}, ...[...new Set(metrics.map(metric => family(metric.name)))].sort().map(value => ({value,label:value}))]);
  const units = $derived([{value:'',label:'All units'}, ...[...new Map(metrics.map(metric => [unitKey(metric),
    {value:unitKey(metric),label:metric.unitKnown === false ? 'Unit not recorded' : metric.unit || 'Unitless'}])).values()].sort((a,b) => a.label.localeCompare(b.label))]);
  $effect(() => { void matches; shown = 50; });
  const types = [
    {value:'',label:'All types'}, {value:'gauge',label:'Gauge'},
    {value:'sum',label:'Sum'}, {value:'counter',label:'Cumulative counter'},
    {value:'histogram',label:'Histogram'},
  ];
  const matches = $derived(metrics.filter(metric => (!type || metric.type === type) &&
    (!prefix || family(metric.name) === prefix) && (!unit || unitKey(metric) === unit) &&
    (!active || (active === 'unknown' ? metric.active === undefined : metric.active === (active === 'active'))) &&
    `${metric.name} ${metric.label ?? ''} ${metric.description ?? ''} ${metric.unit} ${metric.type}`
      .toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const selected = $derived(metrics.find(metric => metric.name === value));
</script>

<section class="metric-catalog" aria-label="Metric catalog" aria-busy={loading}>
  <div class="catalog-filters">
    <SearchInput bind:value={query} label="Search available metrics" placeholder="Search name, description, or unit…"/>
    <SelectField label="Metric type" bind:value={type} options={types}/>
    <SelectField label="Naming family" bind:value={prefix} options={prefixes}/>
    <SelectField label="Unit" bind:value={unit} options={units}/>
    <SelectField label="Activity in selected time range" bind:value={active} options={[
      {value:'',label:'All activity states'}, {value:'active',label:'Active'},
      {value:'inactive',label:'Inactive'}, {value:'unknown',label:'Activity unknown'},
    ]}/>
  </div>
  {#if loading}
    <p role="status">Loading metric catalog…</p>
  {:else if error}
    <p role="alert">{error}</p>
  {:else}
    <p role="status">{matches.length} of {metrics.length} loaded metrics match.
      {#if partial}Partial catalog. Search and facets apply to loaded descriptors only.{/if}
    </p>
    {#if !metrics.length}
      <p>No metrics were recorded in this scope and time range.</p>
    {:else if !matches.length}
      <p>No loaded metrics match. Clear the search or adjust the discovery facets.</p>
    {:else}
      <ul class="catalog-list" aria-label="Available metrics">
        {#each matches.slice(0,shown) as metric (metric.name)}
          <li>
            <button type="button" class="catalog-item" aria-pressed={value === metric.name} {disabled}
              onclick={() => {value = metric.name; onselect?.(metric.name);}}>
              <span class="metric-heading"><span class="metric-label">{metric.label || metric.name}</span>
                <StatusBadge label={metric.type} dot={false}/></span>
              <span class="metric-name">{metric.name}</span>
              <span class="metric-description">{metric.description || 'Description not recorded'}</span>
              <span class="metric-unit">{metric.unitKnown === false ? 'Unit not recorded' : metric.unit || 'Unitless'}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if matches.length > shown}
      <button type="button" onclick={() => shown += 50}>Show next {Math.min(50,matches.length-shown)} metrics</button>
      <p>{shown} matching descriptors shown. Additional descriptors are rendered on request.</p>
    {/if}
    <MetricMetadata metric={selected}/>
    {#if value && !selected}<p role="status">The selected metric is unavailable in this catalog. Adjust the scope or select another metric.</p>{/if}
  {/if}
</section>

<style>
  .metric-catalog {display:grid;gap:16px;min-width:0;}
  .catalog-filters {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px;align-items:end;}
  .catalog-list {list-style:none;margin:0;padding:0;display:grid;gap:8px;max-height:420px;overflow:auto;}
  .catalog-item {display:grid;gap:6px;width:100%;text-align:left;white-space:normal;padding:12px;border:1px solid var(--line);border-radius:var(--control-radius);background:var(--surface);color:var(--ink);}
  .catalog-item[aria-pressed='true'] {border-color:var(--theme-chart-accent);box-shadow:inset 3px 0 var(--theme-chart-accent);}
  .catalog-item:focus-visible {outline:2px solid var(--theme-chart-accent);outline-offset:2px;}
  .metric-heading {display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;}
  .metric-label {font-size:var(--font-size-ui);font-weight:600;}
  .metric-name {font-family:var(--font-mono);font-size:var(--font-size-meta);overflow-wrap:anywhere;}
  .metric-description,.metric-unit,p {color:var(--muted);font-size:var(--font-size-meta);line-height:1.5;}
  p {margin:0;}
  @media(max-width:640px) {.catalog-filters {grid-template-columns:minmax(0,1fr);}}
</style>
