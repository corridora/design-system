<script lang="ts">
  import Icon from './Icon.svelte';
  import type { MarketingLink } from '../marketing.js';

  type Availability = { checked: boolean; label: string };
  type Row = { key?: string; label: string; values: readonly (string | Availability | MarketingLink)[] };
  let {
    caption,
    columns,
    rows,
    highlightColumn = -1,
  }: {
    /** Visually hidden table caption. */
    caption: string;
    /** Header labels: the row-label column first, then one per plan. */
    columns: readonly string[];
    rows: readonly Row[];
    /** Index into the plan values to tint (e.g. the featured plan). */
    highlightColumn?: number;
  } = $props();
</script>

<!-- Comparison matrix with feature labels and one column per offering. -->
<div class="pricing-table">
  <table>
    <caption>{caption}</caption>
    <thead>
      <tr>{#each columns as column}<th scope="col">{column}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each rows as row (row.key ?? row.label)}
        <tr>
          <th scope="row">{row.label}</th>
          {#each row.values as value, index}
            <td data-highlight={index === highlightColumn || undefined}>
              {#if typeof value === 'string'}
                {value}
              {:else if 'href' in value}
                <a href={value.href}>{value.label}</a>
              {:else}
                <span class="availability">
                  <span class="availability-icon" class:available={value.checked}>
                    <Icon name={value.checked ? 'check' : 'close'}
                      label={value.checked ? 'Available' : 'Unavailable'} strokeWidth={2.5} />
                  </span>
                  <span>{value.label}</span>
                </span>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .pricing-table {
    overflow-x: auto;
    border: var(--control-border-width) solid var(--line-strong);
    border-radius: var(--radius-xl);
    background: var(--surface);
  }
  table { width: 100%; border-collapse: collapse; font-size: var(--font-size-lead); line-height: var(--line-height-lead); }
  caption {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }
  th, td { padding: var(--space-4) var(--space-6); text-align: center; border-right: var(--control-border-width) solid var(--line); }
  th:last-child, td:last-child { border-right: 0; }
  th:first-child { width: 46%; text-align: left; }
  thead { background: var(--surface-sunken); }
  .pricing-table tbody tr { background: transparent; }
  .pricing-table tbody :is(th, td) { white-space: normal; }
  thead th { color: var(--ink); font-weight: 600; }
  tbody tr { border-top: var(--control-border-width) solid var(--line); }
  /* Override the shared data-table header style for row labels: these read as body copy. */
  .pricing-table tbody th {
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: inherit;
    line-height: inherit;
    font-weight: var(--font-weight-normal);
    letter-spacing: normal;
    text-transform: none;
  }
  .pricing-table tbody td { background: transparent; color: var(--muted); font-variant-numeric: tabular-nums; }
  .pricing-table tbody td[data-highlight] { background: var(--surface-sunken); color: var(--ink); }
  .pricing-table thead th { border-color: var(--line); }
  td > a { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  td > a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .availability {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-2);
    text-align: left;
  }
  .availability-icon {
    display: flex;
    align-items: center;
    block-size: 1lh;
    color: var(--danger);
  }
  .availability-icon.available { color: var(--success-ink); }
  @media (max-width: 700px) {
    table { font-size: var(--font-size-control); line-height: var(--line-height-control); }
    th, td { padding: var(--space-3) var(--space-2); }
    th:first-child { width: auto; }
    .pricing-table tbody th { overflow-wrap: anywhere; }
  }
</style>
