<script lang="ts">
  import type { Snippet } from 'svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import Tooltip from './Tooltip.svelte';
  import { provideTablePanel } from '../table-panel';
  import {useRequestActivity,provideDataRegion} from '../request-activity.svelte.js';
  let { title = '', subtitle = '', variant = 'default', ariaLabel, children, leading, actions, footer }: {
    title?: string; subtitle?: string; variant?: 'default' | 'subpanels' | 'table' | 'nested'; ariaLabel?: string;
    /** @deprecated Panels expose loading through aria-busy without a visible indicator. */
    showUpdatingIndicator?: boolean;
    children: Snippet; leading?: Snippet; actions?: Snippet; footer?: Snippet;
  } = $props();
  const id = $props.id();
  const nested = $derived(variant === 'nested');
  let tables = $state(0);
  let regions=$state(0);
  const activity=useRequestActivity();
  provideDataRegion(()=>{regions++;return()=>{regions--;};});
  const updating=$derived(!!activity?.busy && (tables>0 || regions>0 || variant==='table'));
  provideTablePanel(() => { tables++; return () => { tables--; }; });
</script>

<section class:panel={!nested} class:sub-panel={nested}
  class:panel--subpanels={variant === 'subpanels'} class:panel--table={variant === 'table'}
  aria-label={ariaLabel} aria-labelledby={!ariaLabel && title ? `${id}-title` : undefined} aria-busy={updating || undefined}>
  {#if title || subtitle || leading || actions}
    <header class:sub-panel-header={nested}>
      {#if leading}{@render leading()}{/if}
      <div class="panel-heading">
        {#if title}<svelte:element this={nested ? 'h4' : 'h3'} id={`${id}-title`}>{title}</svelte:element>{/if}
        {#if subtitle}<Tooltip content={subtitle} label={`About ${title || ariaLabel || 'this panel'}`}/>{/if}
      </div>
      {#if actions}
        <div class="panel-actions">
          {#if actions}{@render actions()}{/if}
        </div>
      {/if}
    </header>
  {/if}
  <div class={nested ? 'sub-panel-content' : 'panel-content'}>{@render children()}</div>
  {#if footer}
    <footer class="panel-footer">
      <ButtonGroup label={`${title || 'Panel'} actions`}>{@render footer()}</ButtonGroup>
    </footer>
  {/if}
</section>

<style>
  header {justify-content:flex-start;gap:var(--space-2,8px);}
  .panel-heading {display:flex;align-items:center;gap:var(--space-2,8px);min-width:0;}
  .panel-actions {display:flex;align-items:center;justify-content:flex-end;gap:var(--space-3,12px);flex-wrap:wrap;margin-inline-start:auto;}
  .panel--subpanels > .panel-content {
    display: grid;
    gap: var(--layout-gap, 12px);
  }
  .sub-panel {
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .sub-panel > .sub-panel-header {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: var(--space-3);
    min-height: 0;
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--panel-header-border);
    background: var(--panel-header-bg);
    color: var(--ink);
  }
  .sub-panel-header h4 {
    margin: 0;
    font-size: var(--font-size-ui);
    font-weight: 600;
    line-height: var(--line-height-ui);
    letter-spacing: 0;
  }
  .sub-panel-content {
    min-width: 0;
    padding: var(--space-3);
  }
  .panel-footer {
    margin: 0;
    padding: var(--space-3) var(--card-padding-inline);
    border-top: 1px solid var(--line);
    color: var(--ink);
    font-size: var(--font-size-ui);
    text-align: start;
  }
  .sub-panel > .panel-footer {
    padding: var(--space-2) var(--space-3);
  }
</style>
