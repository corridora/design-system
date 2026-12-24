<script lang="ts">
  import {onDestroy,untrack} from 'svelte';
  import DataTable from './DataTable.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import {captureStatistics,captureStatisticMetrics,type CaptureObservation,type CaptureStatisticMetric} from '../capture-statistics.js';
  let {observations,identity='',step='first',steps=[],onstepchange,onexport}:{observations:CaptureObservation[];identity?:string;step?:string;steps?:string[];onstepchange?:(step:string)=>void;onexport?:(metric:CaptureStatisticMetric,signal:AbortSignal)=>Promise<unknown>}=$props();
  let primary=$state<CaptureStatisticMetric>('lcp');let exportUrl=$state(''),exportError=$state(''),exporting=$state(false);let exportController:AbortController|undefined;
  const statistics=$derived(captureStatistics(observations,primary));
  const anchor=$derived(observations.find(row=>row.id===statistics.anchor));
  const chosen=$derived(statistics.metrics.find(row=>row.key===primary)!);
  const representative=$derived(observations.find(row=>row.id===statistics.representative));
  const summaryRows=$derived(statistics.metrics.map(row=>({...row,coverage:`${row.count}/${statistics.requested}`,minimum:format(row.min,row.unit),lower:format(row.q1,row.unit),middle:format(row.median,row.unit),upper:format(row.q3,row.unit),maximum:format(row.max,row.unit)})));
  function format(value:number|null,unit:string){return value===null?'Unavailable':`${new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format(value)}${unit==='ms'?' ms':unit==='bytes'?' B':''}`;}
  function resetExport(){exportController?.abort();exporting=false;exportError='';if(exportUrl)URL.revokeObjectURL(exportUrl);exportUrl='';}
  $effect(()=>{identity;observations;primary;untrack(resetExport);});
  onDestroy(resetExport);
  async function prepareExport(){resetExport();const current=new AbortController();exportController=current;exporting=true;try{const value=onexport?await onexport(primary,current.signal):statistics;if(current.signal.aborted)return;exportUrl=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));}catch{if(!current.signal.aborted)exportError='Could not reauthorize the observations export. Refresh the cohort before retrying.';}finally{if(exportController===current)exporting=false;}}
</script>
<section aria-label="Saved capture statistics">
  <p>Observed descriptive statistics from the explicitly selected saved captures. The first eligible capture anchors the recorded conditions. Unknown or different conditions and metric definitions are excluded. These convenience samples do not establish a population percentile, significance or a causal effect.</p>
  <div class="controls">
    <label>Primary metric <select aria-label="Primary metric" bind:value={primary}>{#each captureStatisticMetrics as metric}<option value={metric.key}>{metric.label}</option>{/each}</select></label>
    {#if onstepchange}<label>Measured view or step <select aria-label="Measured view or step" value={step} onchange={event=>onstepchange?.(event.currentTarget.value)}><option value="first">Starting page · first view</option><option value="aggregate">Whole capture</option>{#each steps as id}<option value={id}>Step {id}</option>{/each}</select></label>{/if}
  </div>
  <p role="status">{chosen.count}/{statistics.requested} captures contribute {chosen.label}.{#if chosen.count===1} Single observation.{/if} Condition anchor: {statistics.anchor??'unavailable'}.</p>
  {#if anchor?.conditions}<details><summary>Recorded conditions for this cohort</summary><dl><dt>Browser / engine</dt><dd>{anchor.conditions.browser} {anchor.conditions.browserVersion} · {anchor.conditions.engine}</dd><dt>Location</dt><dd>{anchor.conditions.location}</dd><dt>Viewport</dt><dd>{anchor.conditions.viewport}</dd><dt>CPU slowdown</dt><dd>{anchor.conditions.cpuSlowdown}× host-relative</dd><dt>Network method/profile</dt><dd>{anchor.conditions.shaping}</dd><dt>View policy / selected step</dt><dd>{anchor.conditions.cache} · {step}</dd></dl><p>Matching recorded software conditions do not prove identical host load, physical-device performance or a controlled experiment.</p></details>{/if}
  <p>Quartiles use linear interpolation at (n − 1) × p. Missing values stay unavailable; measured zero remains zero. Each metric has its own included capture count.</p>
  <DataTable label="Observed capture statistics" rows={summaryRows} rowKey={row=>row.key} expandable={false} showFiltering={false} columns={[
    {key:'label',label:'Metric'},{key:'coverage',label:'Included / selected'},{key:'minimum',label:'Minimum'},{key:'lower',label:'Q1'},{key:'middle',label:'Median'},{key:'upper',label:'Q3'},{key:'maximum',label:'Maximum'},
  ]}/>
  {#if chosen.values.length}
    <svg viewBox="0 0 640 70" role="img" aria-label={`${chosen.label} observed values; ${chosen.count} captures`}><line x1="20" x2="620" y1="35" y2="35"/>{#each chosen.values as value}<circle cx={chosen.max===chosen.min?320:20+600*(value.value-chosen.min!)/(chosen.max!-chosen.min!)} cy="35" r="5"><title>{value.id}: {format(value.value,chosen.unit)}</title></circle>{/each}<text x="20" y="65">{format(chosen.min,chosen.unit)}</text><text x="620" y="65" text-anchor="end">{format(chosen.max,chosen.unit)}</text></svg>
  {/if}
  <h3>Representative capture</h3>
  {#if representative}<p>{#if representative.href}<a href={representative.href}>Open representative report</a>{:else}{representative.id}{/if} · {representative.id}. Selected nearest the {chosen.label} sample median, with ties broken by capture time then ID. This is an actual capture, not an averaged recording.</p>{:else}<p>No representative: the primary measurement or compatible conditions are unavailable.</p>{/if}
  <details><summary>Included observations and exclusions</summary><ul>{#each observations as row}<li>{#if row.href}<a href={row.href}>{row.id}</a>{:else}{row.id}{/if} · {chosen.exclusions.find(item=>item.id===row.id)?.reason??`Included: ${format(row.metrics[primary]??null,chosen.unit)}`}</li>{/each}</ul></details>
  {#if exportError}<p role="alert">{exportError}</p>{/if}
  {#if onexport}<p>Export rechecks access to every selected capture and may differ from this displayed snapshot.</p>{/if}
  <ButtonGroup label="Statistics export" align="start"><button type="button" disabled={exporting} onclick={()=>void prepareExport()}>{exporting?'Checking export access…':'Prepare observations JSON'}</button>{#if exportUrl}<a href={exportUrl} download="cbt-observations.json">Download observations JSON</a>{/if}</ButtonGroup>
</section>
<style>
  section{display:grid;gap:var(--space-3);min-width:0;}p{margin:0;color:var(--muted);line-height:var(--line-height-lead);}label{display:grid;gap:var(--space-1);} .controls{display:flex;flex-wrap:wrap;gap:var(--space-3);}li{overflow-wrap:anywhere;margin-block:var(--space-2);}svg{width:100%;max-height:120px;}line{stroke:var(--border);}circle{fill:var(--accent);}text{fill:var(--muted);font-size:12px;}h3{margin:0;}
</style>
