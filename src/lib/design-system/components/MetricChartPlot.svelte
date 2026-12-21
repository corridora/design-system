<script lang="ts">
  import { useDateFormatting } from '../date-format-context';
  import { chartTimeTick } from '../time-series';
  import { formatMetricChartValue, metricChartSummary, type MetricChartConfig, type MetricChartModel, type MetricChartSeries, type MetricChartAxis } from '../metric-chart';
  import ButtonGroup from './ButtonGroup.svelte';
  let { model, config, series, label = 'Metric chart', showZoomControls = false }: {
    model: MetricChartModel; config: MetricChartConfig; series: MetricChartSeries[]; label?: string; showZoomControls?: boolean;
  } = $props();
  const dates = useDateFormatting(), id = $props.id();
  const width = 1000, height = 350, left = 90, right = 90, top = 20, plotHeight = 260, plotWidth = width - left - right;
  let zoom = $state(1), position = $state(1), inspected = $state<number | null>(null);
  let plot = $state<SVGSVGElement>(), frame = $state<HTMLDivElement>(), tooltipX = $state(12);
  const temporal = $derived(config.xAxis === 'time');
  const step = $derived(model.intervalSeconds * 1000);
  const span = $derived(Math.max(step, model.to - model.from));
  const visibleSpan = $derived(span / zoom);
  const from = $derived(model.from + (span - visibleSpan) * position);
  const to = $derived(from + visibleSpan);
  const times = $derived((series[0]?.points ?? []).map(point => point.timestamp).filter(time => time >= from && time < to));
  const pointMaps = $derived(series.map(entry => new Map(entry.points.map(point => [point.timestamp, point]))));
  const summaries = $derived(series.map(entry => metricChartSummary(entry,config.summary)));
  const activeTime = $derived(temporal && inspected !== null ? times[inspected] : undefined);
  const activeSeries = $derived(!temporal && inspected !== null ? series[inspected] : undefined);
  $effect(() => { model.from; model.to; model.intervalSeconds; config.xAxis; showZoomControls; zoom = 1; position = 1; inspected = null; });
  $effect(() => { from; to; series; inspected = null; });

  function axisDomain(side: MetricChartAxis) {
    const settings = config.axes[side];
    const values: number[] = [], stacks = new Map<string,number>();
    series.forEach((entry,index) => {
      if (entry.axis !== side) return;
      const points = temporal ? entry.points.filter(point => point.timestamp >= from && point.timestamp < to) : [{timestamp:index,value:summaries[index]}];
      for (const point of points) {
        if (point.value === null || !Number.isFinite(point.value) || settings.scale === 'log' && point.value <= 0) continue;
        if (config.chartType === 'stacked') {
          const key = `${point.timestamp}:${point.value >= 0 ? '+' : '-'}`;
          stacks.set(key,(stacks.get(key) ?? 0) + point.value);
        } else values.push(point.value);
      }
    });
    values.push(...stacks.values());
    let minimum = values.reduce((min,value) => Math.min(min,value),Infinity);
    let maximum = values.reduce((max,value) => Math.max(max,value),-Infinity);
    if (!values.length) { minimum = settings.scale === 'log' ? 1 : 0; maximum = settings.scale === 'log' ? 10 : 1; }
    if (settings.scale === 'log') {
      minimum = settings.min ?? 10 ** Math.floor(Math.log10(minimum));
      maximum = settings.max ?? 10 ** Math.ceil(Math.log10(maximum));
      if (minimum >= maximum) { if (settings.max !== undefined) minimum = maximum / 10; else maximum = minimum * 10; }
    } else {
      const magnitude = Math.max(Math.abs(minimum),Math.abs(maximum)) || 1;
      const step = 10 ** Math.floor(Math.log10(magnitude)) / 2;
      minimum = settings.min ?? Math.floor(Math.min(0,minimum) / step) * step;
      maximum = settings.max ?? Math.ceil(Math.max(0,maximum) / step) * step;
      if (minimum >= maximum) { if (settings.max !== undefined) minimum = maximum - magnitude; else maximum = minimum + magnitude; }
    }
    return { min: minimum, max: maximum, scale: settings.scale, unit: series.find(entry => entry.axis === side)?.unit ?? '' };
  }
  const domains = $derived({left:axisDomain('left'),right:axisDomain('right')});
  const axisPresent = (side: MetricChartAxis) => series.some(entry => entry.axis === side);
  const x = (timestamp: number) => left + 12 + (timestamp - from) / visibleSpan * (plotWidth - 24);
  const categoryX = (index: number) => left + plotWidth * (index + .5) / Math.max(1,series.length);
  const valid = (value: number | null, side: MetricChartAxis): value is number => value !== null && Number.isFinite(value) && (domains[side].scale !== 'log' || value > 0);
  function y(value: number, side: MetricChartAxis) {
    const axis = domains[side];
    const ratio = axis.scale === 'log' ? (Math.log10(value)-Math.log10(axis.min))/(Math.log10(axis.max)-Math.log10(axis.min)) : (value-axis.min)/(axis.max-axis.min);
    return top + plotHeight * (1-ratio);
  }
  function baseline(side: MetricChartAxis) { const axis = domains[side]; return axis.scale === 'log' ? axis.min : Math.max(axis.min,Math.min(0,axis.max)); }
  function segments(entry: MetricChartSeries) {
    const result: {timestamp:number;value:number}[][] = []; let segment: {timestamp:number;value:number}[] = [];
    for (const point of entry.points) {
      if (point.timestamp < from || point.timestamp >= to) continue;
      if (!valid(point.value,entry.axis)) { if (segment.length) result.push(segment); segment = []; }
      else segment.push({timestamp:point.timestamp,value:point.value});
    }
    if (segment.length) result.push(segment);
    return result;
  }
  function linePath(entry: MetricChartSeries, filled = false) {
    return segments(entry).map(segment => {
      const path = segment.map((point,index) => `${index ? 'L' : 'M'}${x(point.timestamp)},${y(point.value,entry.axis)}`).join(' ');
      return filled ? `${path}L${x(segment.at(-1)!.timestamp)},${y(baseline(entry.axis),entry.axis)}L${x(segment[0].timestamp)},${y(baseline(entry.axis),entry.axis)}Z` : path;
    }).join(' ');
  }
  const bars = $derived.by(() => {
    if (!['bar','stacked'].includes(config.chartType)) return [];
    const stacked = config.chartType === 'stacked', stacks = new Map<string,number>();
    const sides = [...new Set(series.map(entry => entry.axis))];
    const groups = stacked ? sides.length : series.length;
    const barWidth = temporal ? Math.min(32,Math.max(.3,(plotWidth-24)*step/visibleSpan*.76/Math.max(1,groups))) : Math.min(64,plotWidth/Math.max(1,series.length)*.65);
    return series.map((entry,index) => {
      let path = '';
      const points = temporal ? entry.points : [{timestamp:index,value:summaries[index]}];
      for (const point of points) {
        if (temporal && (point.timestamp < from || point.timestamp >= to) || !valid(point.value,entry.axis)) continue;
        const value = point.value as number;
        let bottom = baseline(entry.axis), end = value;
        if (stacked) {
          const key = `${entry.axis}:${point.timestamp}:${value >= 0 ? '+' : '-'}`;
          bottom = stacks.get(key) ?? 0; end = bottom + value; stacks.set(key,end);
        }
        const group = stacked ? sides.indexOf(entry.axis) : index;
        const px = temporal ? x(point.timestamp) + (group - groups/2)*barWidth : categoryX(index)-barWidth/2;
        const py = y(end,entry.axis), bottomY = y(bottom,entry.axis);
        path += `M${px},${py}h${barWidth*.9}v${bottomY-py}h${-barWidth*.9}Z`;
      }
      return {id:entry.id,color:entry.color,path};
    });
  });
  const omitted = $derived(series.reduce((count,entry) => count + entry.points.filter(point => point.value !== null && config.axes[entry.axis].scale === 'log' && point.value <= 0).length,0));
  const clipped = $derived(series.reduce((count,entry) => count + entry.points.filter(point => point.value !== null &&
    (config.axes[entry.axis].min !== undefined && point.value < config.axes[entry.axis].min! || config.axes[entry.axis].max !== undefined && point.value > config.axes[entry.axis].max!)).length,0));
  function inspect(event: PointerEvent) {
    const rect = plot?.getBoundingClientRect();
    if (!rect) return;
    const px = (event.clientX-rect.left)/rect.width*width;
    if (px < left || px > width-right) { inspected = null; return; }
    if (temporal) {
      const timestamp = from + (px-left-12)/(plotWidth-24)*visibleSpan;
      inspected = Math.max(0,Math.min(times.length-1,Math.round((timestamp-(times[0] ?? from))/step)));
    } else inspected = Math.max(0,Math.min(series.length-1,Math.floor((px-left)/plotWidth*series.length)));
    tooltipX = event.clientX - (frame?.getBoundingClientRect().left ?? rect.left) + 12;
  }
  function navigate(event: KeyboardEvent) {
    if (event.key === 'Escape') { inspected = null; return; }
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const count = temporal ? times.length : series.length;
    inspected = event.key === 'Home' ? 0 : event.key === 'End' ? count-1 : Math.max(0,Math.min(count-1,(inspected ?? 0)+(event.key === 'ArrowLeft' ? -1 : 1)));
    tooltipX = 12;
  }
</script>

<div class="metric-chart-plot" class:with-zoom={temporal && showZoomControls} bind:this={frame}>
  {#if temporal && showZoomControls}
    <ButtonGroup label="Chart time window" align="start">
      <button type="button" aria-label="Pan earlier" disabled={zoom === 1 || position <= 0} onclick={() => position = Math.max(0,position-.25)}>←</button>
      <button type="button" aria-label="Zoom in" disabled={visibleSpan <= step*2} onclick={() => zoom = Math.min(zoom*2,Math.max(1,span/(step*2)))}>+</button>
      <button type="button" aria-label="Zoom out" disabled={zoom === 1} onclick={() => zoom = Math.max(1,zoom/2)}>−</button>
      <button type="button" disabled={zoom === 1} onclick={() => {zoom=1;position=1;}}>Reset zoom</button>
      <button type="button" aria-label="Pan later" disabled={zoom === 1 || position >= 1} onclick={() => position = Math.min(1,position+.25)}>→</button>
    </ButtonGroup>
  {/if}
  <div class="plot-scroll">
    <button type="button" class="plot" aria-label={`${label}. Use arrow keys to inspect values and Escape to close the tooltip.`}
      aria-describedby={inspected !== null ? `${id}-tooltip` : undefined}
      onpointermove={inspect} onpointerdown={inspect} onpointerleave={event => {if(event.pointerType !== 'touch') inspected=null;}}
      onkeydown={navigate} onfocus={() => {inspected=0;tooltipX=12;}} onblur={() => inspected=null}>
      <svg bind:this={plot} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <title>{label}</title>
        <defs><clipPath id={`${id}-clip`}><rect x={left} y={top} width={plotWidth} height={plotHeight}/></clipPath></defs>
        {#each [0,.25,.5,.75,1] as fraction}
          <line class="grid" x1={left} x2={width-right} y1={top+plotHeight*(1-fraction)} y2={top+plotHeight*(1-fraction)}/>
          {#each ['left','right'] as side}
            {@const axis = side as MetricChartAxis}
            {@const domain = domains[axis]}
            {@const value = domain.scale === 'log' ? 10**(Math.log10(domain.min)+(Math.log10(domain.max)-Math.log10(domain.min))*fraction) : domain.min+(domain.max-domain.min)*fraction}
            {#if axisPresent(axis)}<text class="axis" x={side === 'left' ? left-10 : width-right+10} y={top+plotHeight*(1-fraction)+4}
              text-anchor={side === 'left' ? 'end' : 'start'}>{formatMetricChartValue(value,'',config.precision)}</text>{/if}
          {/each}
        {/each}
        {#each ['left','right'] as side}
          {@const axis = side as MetricChartAxis}
          {#if axisPresent(axis)}<text class="axis-label" x={side === 'left' ? left : width-right} y="12" text-anchor={side === 'left' ? 'start' : 'end'}>{domains[axis].unit || 'Value'}{domains[axis].scale === 'log' ? ' · log' : ''}</text>{/if}
        {/each}
        <g clip-path={`url(#${id}-clip)`}>
          {#if config.chartType === 'bar' || config.chartType === 'stacked'}
            {#each bars as bar (bar.id)}<path d={bar.path} fill={bar.color} opacity=".86"/>{/each}
          {:else}
            {#each series as entry (entry.id)}
              {#if config.chartType === 'area'}<path d={linePath(entry,true)} fill={entry.color} class="chart-area"/>{/if}
              <path d={linePath(entry)} fill="none" stroke={entry.color} stroke-width="2" vector-effect="non-scaling-stroke"/>
              {#each segments(entry).filter(segment => segment.length === 1) as segment}
                <circle cx={x(segment[0].timestamp)} cy={y(segment[0].value,entry.axis)} r="3" fill={entry.color}/>
              {/each}
            {/each}
          {/if}
          {#if temporal && activeTime !== undefined}<line class="crosshair" x1={x(activeTime)} x2={x(activeTime)} y1={top} y2={top+plotHeight}/>{/if}
        </g>
        {#if temporal}
          {#each [0,1/3,2/3,1] as fraction}
            <text class="axis" x={left+plotWidth*fraction} y={top+plotHeight+23} text-anchor={fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'}><title>{dates.fmtTime(from+visibleSpan*fraction)}</title>{chartTimeTick(from+visibleSpan*fraction,visibleSpan,dates.fmtTime)}</text>
          {/each}
        {:else}
          {#each series as entry,index (entry.id)}
            {#if index % Math.max(1,Math.ceil(series.length/8)) === 0}<text class="axis" x={categoryX(index)} y={top+plotHeight+23} text-anchor="middle"><title>{entry.label}</title>{entry.label.length > 20 ? `${entry.label.slice(0,18)}…` : entry.label}</text>{/if}
          {/each}
        {/if}
        <text class="axis-label" x={left+plotWidth/2} y={height-9} text-anchor="middle">{temporal ? `Time (${dates.timezone})` : `Series · ${config.summary} of displayed buckets`}</text>
      </svg>
    </button>
  </div>
  {#if inspected !== null && (activeTime !== undefined || activeSeries)}
    <div class="plot-tooltip" id={`${id}-tooltip`} role="tooltip" style:left={`clamp(8px, ${tooltipX}px, max(8px, calc(100% - 340px)))`}>
      <strong>{activeTime !== undefined ? dates.fmtTime(activeTime) : activeSeries?.label}</strong>
      {#each series as entry,index (entry.id)}
        {#if temporal || entry.id === activeSeries?.id}
          {@const point = activeTime !== undefined ? pointMaps[index].get(activeTime) : undefined}
          <div class="tooltip-row"><span class="swatch" style:background={entry.color}></span><span>{entry.label}</span>
            <b>{formatMetricChartValue(temporal ? point?.value ?? null : summaries[index],entry.unit,config.precision)}</b></div>
        {/if}
      {/each}
    </div>
  {/if}
  {#if omitted}<p role="status">{omitted} nonpositive bucket values cannot be shown on a logarithmic axis.</p>{/if}
  {#if clipped}<p role="status">{clipped} bucket values fall outside the custom axis bounds. They remain available in the data table and export.</p>{/if}
</div>

<style>
  .metric-chart-plot {position:relative;min-width:0;}
  .plot-scroll {overflow-x:auto;}
  .with-zoom .plot-scroll {margin-top:8px;}
  .plot {display:block;width:100%;min-width:620px;margin:0;padding:0;border:0;border-radius:0;background:transparent;cursor:crosshair;}
  .plot:focus-visible {outline:2px solid var(--focus);outline-offset:-2px;}
  svg {display:block;width:100%;height:auto;}
  .grid {stroke:var(--chart-grid-color);stroke-width:1;}
  .axis {fill:var(--chart-axis-ink);font-family:var(--font-mono);font-size:var(--chart-axis-font-size);font-variant-numeric:tabular-nums;}
  .chart-area {opacity:var(--chart-area-opacity);}
  .axis-label {fill:var(--muted);font-family:var(--font-sans);font-size:var(--chart-axis-font-size);}
  .crosshair {stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4;}
  .plot-tooltip {position:absolute;top:8px;z-index:5;width:max-content;max-width:min(340px,calc(100% - 16px));max-height:260px;overflow:auto;padding:12px;border:1px solid var(--line-strong);border-radius:var(--control-radius);background:var(--surface);color:var(--ink);font-size:var(--font-size-meta);pointer-events:none;}
  .with-zoom .plot-tooltip {top:56px;}
  .plot-tooltip strong {display:block;margin-bottom:8px;}
  .tooltip-row {display:grid;grid-template-columns:8px minmax(0,1fr) auto;gap:7px;align-items:center;margin:6px 0;}
  .tooltip-row > span:nth-child(2) {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .tooltip-row b {font-variant-numeric:tabular-nums;font-weight:var(--font-weight-label);}
  .swatch {width:7px;height:7px;border-radius:var(--radius-full);}
  p {margin:8px 0;color:var(--muted);font-size:var(--font-size-meta);}
</style>
