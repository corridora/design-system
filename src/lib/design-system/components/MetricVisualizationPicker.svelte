<script lang="ts">
  import type { MetricChartConfig } from '../metric-chart';
  let { value = $bindable<MetricChartConfig['chartType']>('line'), disabled = false, onchange }: {
    value?: MetricChartConfig['chartType']; disabled?: boolean;
    onchange?: (value: MetricChartConfig['chartType']) => void;
  } = $props();
  const options = [
    { value: 'line', label: 'Line', description: 'Follow changes over time' },
    { value: 'area', label: 'Area', description: 'Emphasize magnitude over time' },
    { value: 'bar', label: 'Bars', description: 'Compare buckets or series' },
    { value: 'stacked', label: 'Stacked bars', description: 'Compare contributions over time' },
    { value: 'stat', label: 'Values', description: 'Summarize displayed buckets' },
    { value: 'table', label: 'Table', description: 'Inspect exact bucket values' },
  ] as const;
</script>

<fieldset {disabled} class="visualization-picker">
  <legend>Visualization</legend>
  <div class="choices">
    {#each options as option (option.value)}
      <button type="button" {disabled} aria-pressed={value === option.value} aria-label={`${option.label}: ${option.description}`}
        onclick={() => { value = option.value; onchange?.(value); }}>
        <svg viewBox="0 0 80 40" aria-hidden="true" fill="none">
          {#if option.value === 'line' || option.value === 'area'}
            {#if option.value === 'area'}<path d="M5 31 19 22 32 26 46 10 59 17 75 5V36H5Z" fill="currentColor" opacity=".16"/>{/if}
            <path d="M5 31 19 22 32 26 46 10 59 17 75 5" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M5 16 19 20 32 13 46 24 59 21 75 27" stroke="currentColor" opacity=".4" stroke-width="2"/>
          {:else if option.value === 'bar' || option.value === 'stacked'}
            {#each [18,28,13,32,23] as height, index}
              <rect x={6 + index * 14} y={36 - height} width="9" {height} rx="1" fill="currentColor" opacity=".7"/>
              {#if option.value === 'stacked'}<rect x={6 + index * 14} y={36 - height} width="9" height={height * .4} rx="1" fill="currentColor"/>{/if}
            {/each}
          {:else if option.value === 'stat'}
            <text x="40" y="27" text-anchor="middle" fill="currentColor" font-size="23" font-weight="600">142</text>
          {:else}
            <rect x="7" y="5" width="66" height="30" rx="2" stroke="currentColor"/>
            <path d="M7 15H73M7 25H73M29 5V35M51 5V35" stroke="currentColor" opacity=".5"/>
          {/if}
        </svg>
        <strong>{option.label}</strong><span>{option.description}</span>
      </button>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {min-width:0;margin:0;padding:0;border:0;}
  legend {margin-bottom:var(--space-3);color:var(--ink);font-size:var(--font-size-ui);font-weight:var(--font-weight-label);}
  .choices {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:var(--space-2);}
  button {display:grid;justify-items:start;align-content:start;gap:var(--space-2);padding:var(--space-3);border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);text-align:left;min-width:0;}
  button[aria-pressed='true'] {border-color:var(--theme-chart-accent);background:var(--selected);box-shadow:inset 0 0 0 1px var(--theme-chart-accent);}
  button:focus-visible {outline:2px solid var(--theme-chart-accent);outline-offset:3px;}
  svg {width:80px;height:40px;max-width:100%;color:var(--theme-chart-accent);}
  strong {color:var(--ink);font-size:var(--font-size-ui);font-weight:var(--font-weight-label);}
  span {color:var(--muted);font-size:var(--font-size-meta);line-height:var(--line-height-ui);}
</style>
