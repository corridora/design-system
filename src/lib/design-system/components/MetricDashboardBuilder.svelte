<script lang="ts">
  import { tick, untrack } from 'svelte';
  import Panel from './Panel.svelte';
  import TextField from './TextField.svelte';
  import TextAreaField from './TextAreaField.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import MetricChartBuilder from './MetricChartBuilder.svelte';
  import MetricDashboardPanel from './MetricDashboardPanel.svelte';
  import { copyMetricChartConfig, metricChartConfigErrors, metricChartTimeBounds, type MetricChartDataset } from '../metric-chart';
  import { createMetricDashboard, copyMetricDashboard, METRIC_DASHBOARD_PANEL_LIMIT,
    type MetricChartSnapshot, type MetricDashboardDefinition, type MetricDashboardPanelDefinition } from '../metric-dashboard';

  let { dataset, value = $bindable<MetricDashboardDefinition>(createMetricDashboard()), disabled = false,
    onsave, saveLabel = 'Save dashboard' }: {
    dataset: MetricChartDataset; value?: MetricDashboardDefinition; disabled?: boolean;
    onsave?: (dashboard: MetricDashboardDefinition) => void | Promise<void>; saveLabel?: string;
  } = $props();
  let baseline = $state(untrack(() => copyMetricDashboard(value)));
  let saving = $state(false), feedback = $state(''), saveError = $state('');
  let editor = $state<{key:string; panel?:MetricDashboardPanelDefinition; trigger?:HTMLElement} | null>(null);
  let removed = $state<{panel:MetricDashboardPanelDefinition; index:number} | null>(null);
  let addButton: HTMLButtonElement;
  const blocked = $derived(disabled || saving);
  const dirty = $derived(JSON.stringify(value) !== JSON.stringify(baseline));
  const atLimit = $derived(value.panels.length >= METRIC_DASHBOARD_PANEL_LIMIT);
  const invalid = $derived(!value.title.trim() || value.title.length > 100 || value.description.length > 1000 || !value.panels.length ||
    value.panels.some(panel => !panel.title.trim() || panel.config.timeRange === undefined && (panel.from !== dataset.from || panel.to !== dataset.to) || metricChartConfigErrors(panel.config,dataset).length > 0));

  function openEditor(panel?: MetricDashboardPanelDefinition) {
    if (blocked || (!panel && atLimit)) return;
    const trigger = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : undefined;
    editor = {key:crypto.randomUUID(),panel:panel ? {...panel,config:copyMetricChartConfig(panel.config)} : undefined,trigger};
    feedback = ''; saveError = '';
  }
  async function closeEditor() {
    const trigger = editor?.trigger;
    editor = null;
    await tick(); (trigger?.isConnected ? trigger : addButton)?.focus();
  }
  async function acceptChart(chart: MetricChartSnapshot) {
    if (blocked || !editor) return;
    const previous = editor.panel;
    if (!previous && atLimit) throw new Error(`Keep dashboards to ${METRIC_DASHBOARD_PANEL_LIMIT} panels.`);
    const panel: MetricDashboardPanelDefinition = {...chart,config:copyMetricChartConfig(chart.config),id:previous?.id ?? crypto.randomUUID(),width:previous?.width ?? 'half'};
    value = {...value,panels:previous ? value.panels.map(entry => entry.id === previous.id ? panel : entry) : [...value.panels,panel]};
    feedback = `${chart.title} ${previous ? 'updated in' : 'added to'} the dashboard draft.`;
    await closeEditor();
  }
  function move(id: string, direction: -1 | 1) {
    if (blocked || editor) return;
    const panels = [...value.panels], index = panels.findIndex(panel => panel.id === id), next = index + direction;
    if (index < 0 || next < 0 || next >= panels.length) return;
    [panels[index],panels[next]] = [panels[next],panels[index]];
    value = {...value,panels}; feedback = `${panels[next].title} moved ${direction === -1 ? 'earlier' : 'later'}.`;
  }
  function duplicate(panel: MetricDashboardPanelDefinition) {
    if (blocked || editor || atLimit) return;
    const index = value.panels.findIndex(entry => entry.id === panel.id);
    const copy = {...panel,id:crypto.randomUUID(),title:`${panel.title.slice(0,93)} (copy)`,config:copyMetricChartConfig(panel.config)};
    value = {...value,panels:[...value.panels.slice(0,index+1),copy,...value.panels.slice(index+1)]};
    feedback = `${panel.title} duplicated.`;
  }
  function remove(panel: MetricDashboardPanelDefinition) {
    if (blocked || editor) return;
    removed = {panel,index:value.panels.findIndex(entry => entry.id === panel.id)};
    value = {...value,panels:value.panels.filter(entry => entry.id !== panel.id)};
    feedback = `${panel.title} removed. You can undo this removal.`;
  }
  function undoRemove() {
    if (blocked || editor || !removed || atLimit) return;
    const panels = [...value.panels]; panels.splice(removed.index,0,removed.panel);
    value = {...value,panels}; removed = null; feedback = 'Panel restored.';
  }
  async function save() {
    if (blocked || editor || invalid || !dirty || !onsave) return;
    saving = true; saveError = ''; feedback = '';
    const snapshot = copyMetricDashboard(value);
    snapshot.title = snapshot.title.trim();
    snapshot.panels = snapshot.panels.map(panel => ({...panel,...metricChartTimeBounds(dataset,panel.config)}));
    try {
      await onsave(copyMetricDashboard(snapshot));
      value = snapshot; baseline = copyMetricDashboard(snapshot); removed = null;
      feedback = 'Dashboard saved.';
    } catch (error) { saveError = error instanceof Error ? error.message : 'The dashboard could not be saved. Your draft is still available.'; }
    finally { saving = false; }
  }
</script>

<div class="metric-dashboard-builder" aria-busy={saving}>
  <Panel title="Dashboard" subtitle="Build charts from the loaded observations, then arrange them into a dashboard. Each panel retains its settings and selected time range.">
    {#snippet actions()}
      <StatusBadge label={dirty ? 'Unsaved changes' : 'No unsaved changes'} tone={dirty ? 'warning' : 'neutral'}/>
    {/snippet}
    <div class="dashboard-fields">
      <TextField label="Dashboard name" bind:value={() => value.title, title => value = {...value,title}} maxlength={100} disabled={blocked || !!editor}/>
      <TextAreaField label="Description" bind:value={() => value.description, description => value = {...value,description}} maxlength={1000} rows={2} disabled={blocked || !!editor} placeholder="What should this dashboard help you understand?"/>
    </div>
    {#snippet footer()}
      <span>{value.panels.length} / {METRIC_DASHBOARD_PANEL_LIMIT} panels · Per-chart time ranges · {dataset.source ?? 'Loaded metric observations'}</span>
      <button type="button" bind:this={addButton} class="btn-secondary" disabled={blocked || !!editor || atLimit} onclick={() => void openEditor()}>Add chart</button>
      <button type="button" disabled={blocked || !!editor || !dirty} onclick={() => {value=copyMetricDashboard(baseline);removed=null;saveError='';feedback='Dashboard changes discarded.';}}>Discard dashboard changes</button>
      {#if removed}<button type="button" disabled={blocked || !!editor || atLimit} onclick={undoRemove}>Undo remove</button>{/if}
      {#if onsave}<button type="button" class="btn-secondary" disabled={blocked || !!editor || invalid || !dirty} onclick={() => void save()}>{saving ? 'Saving…' : saveLabel}</button>{/if}
    {/snippet}
  </Panel>
  {#if !value.title.trim()}<p role="status">Enter a dashboard name before saving.</p>{/if}
  {#if !onsave}<p class="note">This dashboard is a preview. Changes are not saved.</p>{/if}
  {#if atLimit}<p role="status">Panel limit reached. Remove a panel to add another chart.</p>{/if}
  {#if feedback}<p class="note" role="status">{feedback}</p>{/if}
  {#if saveError}<p class="error" role="alert">{saveError}</p>{/if}
  {#if !value.panels.length}
    <div class="empty">
      <svg viewBox="0 0 64 48" aria-hidden="true"><rect x="2" y="2" width="60" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 35 21 23 32 28 43 13 54 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <h3>Your first chart starts here</h3><p>Select a metric, choose a visualization, and add it to this dashboard.</p>
      <button type="button" class="primary-action" disabled={blocked || !!editor} onclick={() => void openEditor()}>Create first chart</button>
      {#if !dataset.metrics.length}<p role="status">No metrics are listed. Enter an exact metric name in a calculated series to continue.</p>{/if}
    </div>
  {:else}
    <div class="dashboard-grid" aria-label="Dashboard charts">
      {#each value.panels as panel, index (panel.id)}
        <div class="dashboard-cell" class:full={panel.width === 'full'}>
          <MetricDashboardPanel {panel} {dataset} editable disabled={blocked || !!editor} first={index === 0} last={index === value.panels.length-1}
            onedit={() => void openEditor(panel)} onduplicate={atLimit ? undefined : () => duplicate(panel)} onremove={() => remove(panel)} onmove={direction => move(panel.id,direction)}
            onresize={width => {if(!blocked)value={...value,panels:value.panels.map(entry=>entry.id===panel.id?{...entry,width}:entry)};}}
            onconfigchange={config => {if(!blocked)value={...value,panels:value.panels.map(entry=>entry.id===panel.id?{...entry,config}:entry)};}}/>
        </div>
      {/each}
    </div>
  {/if}
  {#if editor}
    {#key editor.key}
      <MetricChartBuilder {dataset} presentation="modal" initialConfig={editor.panel ? JSON.stringify(editor.panel.config) : ''} initialTitle={editor.panel?.title ?? 'Untitled widget'}
        loading={blocked} onaddtodashboard={acceptChart} oncancel={() => void closeEditor()}/>
    {/key}
  {/if}
</div>

<style>
  .metric-dashboard-builder {display:grid;gap:var(--space-4);min-width:0;container-type:inline-size;}
  .dashboard-fields {display:grid;grid-template-columns:minmax(0,1fr);gap:var(--space-4);align-items:start;}
  .dashboard-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4);align-items:start;}
  .dashboard-cell {min-width:0;}
  .full {grid-column:1/-1;}
  .empty {display:grid;justify-items:center;gap:var(--space-4);padding:var(--space-8) var(--space-4);border:1px dashed var(--line);border-radius:var(--radius);text-align:center;}
  .empty svg {width:64px;color:var(--theme-chart-accent);}
  h3,p {margin:0;}
  h3 {color:var(--ink);font-size:var(--font-size-ui);}
  p,.note {color:var(--muted);font-size:var(--font-size-meta);overflow-wrap:anywhere;}
  .error {color:var(--theme-danger);}
  @container(max-width:850px) {.dashboard-grid {grid-template-columns:minmax(0,1fr);}}
</style>
