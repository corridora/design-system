<script lang="ts">
  type Phase = 'request' | 'wait' | 'response';
  type Row = {
    label: string;
    /** Offset from the first request, in ms. */
    start: number;
    /** Phase durations in ms, drawn in order: request → wait → response. */
    timing: Partial<Record<Phase, number>>;
    /** The slow span: its wait is filled with the signal color and its total is emphasised. */
    slow?: boolean;
  };
  let {
    rows,
    label,
    domain,
    tick,
    originLabel = '',
    phaseLabels,
    unit = 'ms',
  }: {
    rows: readonly Row[];
    /** Accessible description of the whole chart. */
    label: string;
    /** Length of the time axis in ms. */
    domain: number;
    /** Distance between ticks in ms. */
    tick: number;
    /** Label for the zero tick, e.g. "Start" (defaults to "0 ms"). */
    originLabel?: string;
    /** Legend names for the request, wait and response phases. */
    phaseLabels: Record<Phase, string>;
    unit?: string;
  } = $props();
  const phases: Phase[] = ['request', 'wait', 'response'];
  const format = (ms: number) => `${ms.toLocaleString('en-US')} ${unit}`;
  const ticks = $derived(Array.from({ length: Math.floor(domain / tick) + 1 }, (_, index) => index * tick));
  const total = (row: Row) => phases.reduce((sum, phase) => sum + (row.timing[phase] ?? 0), 0);
  // Bars draw in from their start offset the first time the chart is on screen (and each time a walkthrough
  // step re-creates it). Server-rendered and reduced-motion output is the finished chart.
  let root = $state<HTMLElement>();
  let motion = $state<'armed' | 'drawn' | undefined>();
  $effect(() => {
    if (!root || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    motion = 'armed';
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      motion = 'drawn';
    }, { threshold: 0.4 });
    observer.observe(root);
    return () => observer.disconnect();
  });
</script>

<div class="request-waterfall" role="img" aria-label={label} bind:this={root} data-motion={motion}>
  <div class="rw-grid">
    <div class="rw-axis" aria-hidden="true">
      {#each ticks as value, index}
        <span class="rw-tick" class:origin={index === 0} style:--x={value / domain}>{index === 0 && originLabel ? originLabel : format(value)}</span>
      {/each}
    </div>
    <div class="rw-gridlines" aria-hidden="true" style:grid-row={`2 / span ${rows.length}`}>
      {#each ticks as value}<i style:--x={value / domain}></i>{/each}
    </div>
    {#each rows as row, index}
      <span class="rw-label" class:slow={row.slow} style:grid-row={index + 2}>{row.label}</span>
      <span class="rw-track" style:grid-row={index + 2}>
        <span class="rw-bar" style:--i={index} style:--x={row.start / domain} style:--w={total(row) / domain}>
          {#each phases as phase}
            {#if row.timing[phase]}<i data-phase={phase} class:problem={row.slow && phase === 'wait'} style:flex-grow={row.timing[phase]}></i>{/if}
          {/each}
        </span>
        <em class:slow={row.slow} style:--i={index} style:--x={(row.start + total(row)) / domain}>{format(total(row))}</em>
      </span>
    {/each}
  </div>
  <ul class="rw-legend">
    {#each phases as phase}
      <li><i data-phase={phase}></i>{phaseLabels[phase]}</li>
    {/each}
  </ul>
</div>

<style>
  /* Request waterfall: rows are requests on a shared ms axis; each bar starts at its offset and splits into phases. */
  .request-waterfall {
    --waterfall-label: var(--marketing-waterfall-label-width);
    /* Room after the axis end for the last bar's duration. */
    --waterfall-end: var(--marketing-waterfall-value-space);
    display: grid;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4) var(--space-4);
    background: var(--surface);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-lg);
    container-type: inline-size;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .rw-grid {
    display: grid;
    grid-template-columns: var(--waterfall-label) minmax(0, 1fr);
    grid-auto-rows: var(--space-8);
    align-items: center;
  }
  /* Positions are fractions of the plot (the track minus the end gutter). */
  .rw-axis, .rw-gridlines, .rw-track { position: relative; grid-column: 2; height: 100%; }
  .rw-axis { grid-row: 1; border-bottom: var(--control-border-width) solid var(--line); }
  .rw-tick {
    position: absolute;
    bottom: var(--space-2);
    left: calc(var(--x) * (100% - var(--waterfall-end)));
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .rw-tick.origin { transform: none; color: var(--ink); }
  .rw-gridlines { height: auto; align-self: stretch; pointer-events: none; }
  .rw-gridlines i {
    position: absolute;
    inset-block: 0;
    left: calc(var(--x) * (100% - var(--waterfall-end)));
    border-left: var(--control-border-width) dashed var(--line);
  }
  .rw-label {
    grid-column: 1;
    overflow: hidden;
    padding-right: var(--space-3);
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--font-size-nested);
  }
  .rw-label.slow { color: var(--ink); }
  .rw-track { border-bottom: var(--control-border-width) solid var(--line); }
  .rw-bar {
    position: absolute;
    top: 50%;
    left: calc(var(--x) * (100% - var(--waterfall-end)));
    display: flex;
    gap: var(--control-border-width);
    width: calc(var(--w) * (100% - var(--waterfall-end)));
    height: var(--marketing-waterfall-bar-height);
    overflow: hidden;
    transform: translateY(-50%);
    border-radius: var(--radius-sm);
  }
  .rw-bar i { flex-basis: 0; min-width: var(--control-border-width); }
  i[data-phase='request'] { background: var(--marketing-waterfall-request); }
  i[data-phase='wait'] { background: var(--marketing-waterfall-wait); }
  i[data-phase='response'] { background: var(--marketing-waterfall-response); }
  i[data-phase='wait'].problem { background: var(--marketing-waterfall-problem); }
  em {
    position: absolute;
    top: 50%;
    left: calc(var(--x) * (100% - var(--waterfall-end)) + var(--space-2));
    transform: translateY(-50%);
    font-style: normal;
    white-space: nowrap;
  }
  em.slow { color: var(--ink); font-weight: 600; }
  .rw-legend { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-4); margin: 0; padding: 0; list-style: none; }
  .rw-legend li { display: inline-flex; align-items: center; gap: var(--space-2); }
  .rw-legend i { width: var(--space-3); height: var(--marketing-waterfall-bar-height); border-radius: var(--radius-sm); }
  /* Draw-in: each bar wipes from its start offset, rows staggered; its duration fades in as the bar lands. */
  [data-motion='armed'] .rw-bar { clip-path: inset(0 100% 0 0); }
  [data-motion='armed'] em { opacity: 0; }
  [data-motion='drawn'] .rw-bar {
    animation: rw-draw var(--marketing-waterfall-draw-duration) var(--marketing-ease) both;
    animation-delay: calc(var(--i) * var(--marketing-waterfall-draw-stagger));
  }
  [data-motion='drawn'] em {
    animation: rw-value var(--duration) var(--ease) both;
    animation-delay: calc(var(--i) * var(--marketing-waterfall-draw-stagger) + var(--marketing-waterfall-draw-duration) * 0.6);
  }
  @keyframes rw-draw { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
  @keyframes rw-value { from { opacity: 0; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .rw-bar, em { animation: none !important; clip-path: none !important; opacity: 1 !important; }
  }
  /* Narrow: each request's name sits above its bar, so the time axis keeps the full width. */
  @container (max-width: 480px) {
    .rw-grid { --waterfall-end: var(--marketing-waterfall-value-space-sm); grid-auto-rows: var(--space-10); }
    .rw-axis { grid-row: 1; height: var(--space-8); align-self: end; }
    .rw-axis, .rw-gridlines, .rw-track, .rw-label { grid-column: 1 / -1; }
    .rw-label { position: relative; align-self: start; justify-self: start; padding-top: var(--space-1); background: var(--surface); font-size: var(--font-size-meta); }
    .rw-bar, em { top: 70%; }
    .rw-tick:nth-child(even) { display: none; }
  }
</style>
