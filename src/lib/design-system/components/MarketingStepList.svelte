<script lang="ts">
  type Step = { title: string; description?: string; number?: string };
  let {
    steps,
    numbered = true,
    layout = 'rows',
    label,
  }: {
    steps: readonly Step[];
    /** Show 01, 02… (or each step's own number) in mono beside the title. */
    numbered?: boolean;
    /** rows: ruled list, number · title · description across; columns: side-by-side cells divided by rules. */
    layout?: 'rows' | 'columns';
    label?: string;
  } = $props();
</script>

<!-- Ruled, numbered marketing list for workflows, principles, and setup steps. -->
<ol class="marketing-step-list" data-layout={layout} data-numbered={numbered || undefined} aria-label={label}>
  {#each steps as step, index (step.title)}
    <li>
      {#if numbered}<span class="marketing-step-number" aria-hidden="true">{step.number ?? String(index + 1).padStart(2, '0')}</span>{/if}
      <h3>{step.title}</h3>
      {#if step.description}<p>{step.description}</p>{/if}
    </li>
  {/each}
</ol>

<style>
  .marketing-step-list {
    display: grid;
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: var(--control-border-width) solid var(--line);
  }
  li {
    display: grid;
    gap: var(--space-2);
    align-content: start;
    padding-block: var(--space-6);
    border-bottom: var(--control-border-width) solid var(--line);
  }
  [data-layout='rows'] li {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    column-gap: calc(var(--space-8) + var(--space-2));
  }
  [data-layout='rows'][data-numbered] li { grid-template-columns: var(--marketing-step-number-width) minmax(0, 0.8fr) minmax(0, 1.2fr); }
  [data-layout='columns'] { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
  [data-layout='columns'] li { padding-inline: 0 var(--space-6); }
  [data-layout='columns'] li + li { padding-left: var(--space-6); border-left: var(--control-border-width) solid var(--line); }
  .marketing-step-number {
    padding-top: var(--space-1);
    color: var(--link);
    font-family: var(--font-mono);
    font-size: var(--font-size-nested);
    font-weight: 600;
  }
  h3 {
    margin: 0;
    color: var(--ink);
    font-size: var(--font-size-h4);
    line-height: var(--line-height-h4);
    font-weight: 600;
  }
  p { margin: 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  @media (max-width: 800px) {
    [data-layout='rows'] li, [data-layout='rows'][data-numbered] li { grid-template-columns: minmax(0, 1fr); }
    [data-layout='columns'] li + li { padding-left: 0; border-left: 0; }
  }
</style>
