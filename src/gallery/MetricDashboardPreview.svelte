<script lang="ts">
  import MetricDashboardBuilder from '../lib/design-system/components/MetricDashboardBuilder.svelte';
  import { createMetricChartConfig } from '../lib/design-system/metric-chart';
  import { createMetricDashboard, type MetricDashboardDefinition } from '../lib/design-system/metric-dashboard';
  import { computedDataset as analyticsDataset } from './fixtures';

  function example(): MetricDashboardDefinition {
    return {version:1,title:'Service health',description:'Latency and resource usage across checkout, payments, and API. Synthetic data for exploring chart authoring.',
      panels:[
        {name:'request.duration',title:'Request latency by service',type:'line'},
        {name:'process.cpu.utilization',title:'CPU utilization by service',type:'area'},
        {name:'process.memory.usage',title:'Latest memory usage',type:'stat'},
        {name:'queue.depth',title:'Queue utilization',type:'line'},
      ].map((entry,index) => {
        const config = createMetricChartConfig(analyticsDataset,entry.name);
        config.chartType = entry.type as typeof config.chartType; config.intervalSeconds = 300;
        if (entry.type === 'stat') config.aggregation = 'last';
        if (entry.name === 'queue.depth') {
          config.metrics=[];
          config.formula={enabled:true,expression:'queued / capacity * 100',label:'Queue utilization',unit:'%',axis:'left',
            inputs:[{metric:'queue.depth',alias:'queued'},{metric:'queue.capacity',alias:'capacity'}]};
        }
        return {id:`example-${index}`,title:entry.title,config,width:index === 2 ? 'full' : 'half',
          from:analyticsDataset.from,to:analyticsDataset.to,source:analyticsDataset.source};
      })};
  }
  let value = $state(example()), revision = $state(0), message = $state('');
</script>

<div class="dashboard-demo">
  <div class="demo-toolbar" aria-label="Dashboard example controls">
    <span class="demo-label">Interactive example · synthetic data</span>
    <button type="button" onclick={() => {value=createMetricDashboard();revision++;message='Started an empty dashboard draft.';}}>Start empty</button>
    <button type="button" onclick={() => {value=example();revision++;message='Example restored.';}}>Reset example</button>
  </div>
  {#if message}<p role="status">{message}</p>{/if}
  {#key revision}<MetricDashboardBuilder dataset={analyticsDataset} bind:value/>{/key}
</div>

<style>
  .dashboard-demo {display:grid;gap:var(--space-4);min-width:0;}
  .demo-toolbar {display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-3);padding-bottom:var(--space-4);border-bottom:1px solid var(--line);}
  .demo-label,p {color:var(--muted);font-size:var(--font-size-meta);}
  .demo-label {margin-inline-end:auto;}
  p {margin:0;}
</style>
