<script lang="ts">
 import {onMount} from 'svelte';
 import {useDataRegion} from '../request-activity.svelte.js';
 const register=useDataRegion();onMount(()=>register?.());
 import {chartColor} from '../theme-colors.js';
 import Tooltip from './Tooltip.svelte';
 import {chartAxisLabels,chartReferencePoints,nearestChartIndex,chartTooltipValues,chartTooltipValue} from '../time-series.js';
 import type {Point} from '../types.js';
 import {useDateFormatting} from '../date-format-context.js';
 const dates=useDateFormatting();
 let {data,color='var(--chart-1)',height=180,filled=true,lines=[],stacked=false,maxValue,unit='',ticks=3,label='Time series chart',seriesLabel='Value'}: {data:Point[];color?:string;height?:number;filled?:boolean;lines?:{data:Point[];color:string;label:string}[];stacked?:boolean;maxValue?:number;unit?:string;ticks?:number;label?:string;seriesLabel?:string}=$props();
 const allSeries=$derived([{data,color,label:seriesLabel},...lines]);
 const stackTotals=$derived(data.map((point,index)=>({...point,value:allSeries.reduce((sum,series)=>sum+(series.data[index]?.value??0),0)})));
 const stackLayers=$derived.by(()=>{
   const totals=data.map(()=>0);
   return allSeries.map(series=>{
     const bottom=data.map((point,index)=>({...point,value:totals[index]??0}));
     const top=data.map((point,index)=>({...point,value:(totals[index]??0)+(series.data[index]?.value??0)}));
     top.forEach((point,index)=>{totals[index]=point.value;});
     return {color:series.color,top,bottom};
   });
 });
 let max=$derived(maxValue??Math.max(1,...(stacked?stackTotals.map(point=>point.value):[...data.map(d=>d.value),...lines.flatMap(l=>l.data.map(d=>d.value))]))*1.12);
 function coords(points:Point[],reverse=false){const positions=points.map((d,i)=>`${i/Math.max(1,points.length-1)*100},${100-d.value/max*100}`);return (reverse?positions.reverse():positions).join(' ')}
 function axisLabel(n:number){return unit==='s'?(n===0?'0ms':n<1?`${Math.round(n*1000)}ms`:`${n.toFixed(1)}s`):`${Math.round(n)}${n===0?'':unit}`}
 const instanceId=$props.id(),tooltipId=`${instanceId}-point`;
 let inspected=$state<number|null>(null),tooltipOpen=$state(false);
 let plot=$state<SVGSVGElement>(),anchor=$state<SVGRectElement>();
 const reference=$derived(chartReferencePoints(data,lines));
 const point=$derived(inspected===null?null:chartTooltipValues(data,lines,inspected,seriesLabel));
 const tooltipContent=$derived(point?[...(stacked?[`Total: ${chartTooltipValue(stackTotals[inspected??0]?.value,unit)}`]:[]),...point.values.map(entry=>`${entry.label}: ${chartTooltipValue(entry.value,unit)}${entry.pointLabel!==undefined && entry.pointLabel!==point?.label?` (${entry.pointLabel})`:''}`)].join('\n'):'');
 const pointX=$derived((inspected??0)/Math.max(1,reference.length-1)*100);
 const pointY=$derived(100-Math.max(0,Math.min(1,((stacked?stackTotals:reference)[inspected??0]?.value??0)/max))*100);
 $effect(()=>{data;lines;inspected=null;tooltipOpen=false;});
 function inspect(event:PointerEvent) {
   const bounds=plot?.getBoundingClientRect();
   if(!bounds || bounds.width<=0)return;
   inspected=nearestChartIndex((event.clientX-bounds.left)/bounds.width,reference.length);
   tooltipOpen=inspected!==null;
 }
 function showPoint(index:number) {inspected=nearestChartIndex(index/Math.max(1,reference.length-1),reference.length);tooltipOpen=inspected!==null;}
 function close(){inspected=null;tooltipOpen=false;}
 function navigate(event:KeyboardEvent) {
   if(event.key==='Escape'){close();event.preventDefault();return;}
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   showPoint(event.key==='Home'?0:event.key==='End'?reference.length-1:Math.max(0,Math.min(reference.length-1,(inspected??0)+(event.key==='ArrowLeft'?-1:1))));
 }
</script>
<div class="chart" style:height={`${height}px`}>
  <div class="chart-grid">{#each Array.from({length:ticks+1},(_,i)=>max*(1-i/ticks)) as value}<span>{axisLabel(value)}</span>{/each}</div>
  <button type="button" class="chart-plot" disabled={!reference.length}
    aria-label={`${label}. Hover for values, or use the arrow keys to move between points.`} aria-describedby={tooltipOpen?tooltipId:undefined}
    onpointermove={inspect} onpointerdown={inspect} onpointerleave={event=>{if(document.activeElement!==event.currentTarget)close();}}
    onfocus={()=>{if(inspected===null)showPoint(reference.length-1);}} onblur={close}
    onclick={()=>{if(inspected===null)showPoint(reference.length-1);else tooltipOpen=true;}} onkeydown={navigate}>
    <svg bind:this={plot} viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
      {#each Array.from({length:ticks+1},(_,i)=>i/ticks*100) as y}<line x1="0" y1={y} x2="100" y2={y} stroke="var(--chart-grid-color)" stroke-width=".5" vector-effect="non-scaling-stroke"/>{/each}
      {#if stacked}
        {#each stackLayers as layer}
          <polygon points={`${coords(layer.top)} ${coords(layer.bottom,true)}`} fill={chartColor(layer.color)} opacity=".7"/>
          <polyline points={coords(layer.top)} fill="none" stroke={chartColor(layer.color)} stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        {/each}
      {:else}
        {#if filled}<polygon class="chart-area" points={`0,100 ${coords(data)} 100,100`} fill={chartColor(color)}/>{/if}
        <polyline class="chart-line" points={coords(data)} fill="none" stroke={chartColor(color)} stroke-width="1.75" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
        {#each lines as line}<polyline points={coords(line.data)} fill="none" stroke={chartColor(line.color)} stroke-width="1.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>{/each}
      {/if}
      {#if inspected!==null}<line x1={pointX} x2={pointX} y1="0" y2="100" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>{/if}
      {#key inspected}<rect bind:this={anchor} x={pointX} y={pointY} width=".01" height=".01" fill="transparent" pointer-events="none"/>{/key}
    </svg>
  </button>
  <Tooltip id={tooltipId} anchorElement={anchor??null} header={point?.label} content={tooltipContent} placement="top" bind:open={tooltipOpen}>
    {#snippet trigger()}{/snippet}
  </Tooltip>
  <div class="axis">{#each chartAxisLabels(reference,dates.fmtTime) as label}<span>{label}</span>{/each}</div>
</div>
<style>
  .chart-plot {display:block;flex:1;min-width:0;min-height:0;width:100%;height:100%;padding:0;border:0;border-radius:0;background:transparent;color:inherit;cursor:crosshair;}
  .chart-plot:focus-visible {outline:2px solid var(--focus);outline-offset:3px;}
</style>
