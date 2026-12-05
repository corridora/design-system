<script lang="ts">
  import type { Snippet } from 'svelte';
  import CheckboxField from './CheckboxField.svelte';
  import Icon from './Icon.svelte';
  import Panel from './Panel.svelte';

  let {
    label = 'Filters',
    description = '',
    alwaysVisible = $bindable(true),
    alwaysCollapsible = false,
    overlay = false,
    expanded = $bindable(true),
    children,
    summary,
    checkboxes,
    headerActions,
    actions: groupActions,
  }: {
    label?: string;
    description?: string;
    alwaysVisible?: boolean;
    /** Always show disclosure and omit the Always visible preference. */
    alwaysCollapsible?: boolean;
    /** Expand the editor over following content without changing layout height. */
    overlay?: boolean;
    expanded?: boolean;
    children?: Snippet;
    /** Content that remains visible when the editing controls collapse. */
    summary?: Snippet;
    checkboxes?: Snippet;
    /** Controls that remain in the panel header when the body collapses. */
    headerActions?: Snippet;
    actions?: Snippet;
  } = $props();
  const uid = $props.id();
  const visible = $derived(alwaysCollapsible ? expanded : alwaysVisible || expanded);
  let body = $state<HTMLDivElement>();

  $effect(() => {
    if (!overlay || !visible || !body) return;
    const panel = body;
    const anchor = panel.parentElement;
    if (!anchor) return;

    // A native popover escapes ancestor clipping and page stacking contexts.
    panel.showPopover();
    const position = () => {
      const bounds = anchor.getBoundingClientRect();
      const gutter = 8;
      const width = Math.max(0, Math.min(bounds.width + 2, window.innerWidth - gutter * 2));
      panel.style.width = `${width}px`;
      panel.style.left = `${Math.max(gutter, Math.min(bounds.left - 1, window.innerWidth - width - gutter))}px`;
      const below = Math.max(0, window.innerHeight - bounds.bottom - gutter);
      const above = Math.max(0, bounds.top - gutter);
      const upwards = below < Math.min(panel.scrollHeight, 200) && above > below;
      const maxHeight = Math.min(window.innerHeight * 0.7, 640, upwards ? above : below);
      panel.style.maxHeight = `${maxHeight}px`;
      panel.style.top = `${Math.max(gutter, upwards ? bounds.top - Math.min(panel.scrollHeight, maxHeight) : bounds.bottom)}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(anchor);
    observer.observe(panel);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    window.visualViewport?.addEventListener('resize', position);
    window.visualViewport?.addEventListener('scroll', position);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      window.visualViewport?.removeEventListener('resize', position);
      window.visualViewport?.removeEventListener('scroll', position);
      if (panel.matches(':popover-open')) panel.hidePopover();
      for (const property of ['width', 'left', 'top', 'max-height']) panel.style.removeProperty(property);
    };
  });
</script>

<div class="filter-group" class:filter-group--overlay={overlay} class:is-collapsed={!visible} class:has-summary={!!summary} class:has-header-actions={!!headerActions}>
  <Panel title={label} subtitle={description} ariaLabel={label}>
    {#snippet leading()}
      {#if alwaysCollapsible || !alwaysVisible}
        <button type="button" class="filter-group-toggle" aria-expanded={visible}
          aria-controls={`${uid}-filters`} aria-label={`${visible ? 'Collapse' : 'Expand'} ${label}`}
          onclick={() => expanded = !expanded}>
          <Icon name={visible ? 'down' : 'chevron'} size={14}/>
        </button>
      {/if}
    {/snippet}
    {#snippet actions()}
      {#if headerActions}<div class="filter-group-header-actions">{@render headerActions()}</div>{/if}
      {#if !alwaysCollapsible}
        <div class="filter-group-visibility">
          <CheckboxField label="Always visible" variant="switch" bind:checked={alwaysVisible}/>
        </div>
      {/if}
    {/snippet}
    {#if summary}<div class="filter-group-summary">{@render summary()}</div>{/if}
    <div id={`${uid}-filters`} class="filter-group-body" bind:this={body}
      popover={overlay ? 'manual' : undefined} hidden={!visible}>
      <div class="filter-group-controls">
        {#if children}{@render children()}{/if}
        {#if groupActions}<div class="filter-group-actions">{@render groupActions()}</div>{/if}
      </div>
      {#if checkboxes}
        <div class="filter-group-checkboxes" role="group" aria-label={`${label} options`}>{@render checkboxes()}</div>
      {/if}
    </div>
  </Panel>
</div>

<style>
  .filter-group {
    min-width: 0;
    margin-bottom: 12px;
  }
  .filter-group :global(.panel) {
    margin-bottom: 0;
  }
  .filter-group.has-header-actions :global(.panel > header) {
    flex-wrap: wrap;
    gap: 12px;
  }
  .filter-group.has-header-actions :global(.panel-actions) {
    flex: 1 1 520px;
    min-width: 0;
  }
  .filter-group-header-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex: 1 1 320px;
    min-width: 0;
  }
  .filter-group.is-collapsed:not(.has-summary) :global(.panel-content) {
    display: none;
  }
  .filter-group:not(.is-collapsed) .filter-group-summary {
    margin-bottom: 16px;
  }
  .filter-group--overlay {
    position: relative;
  }
  .filter-group--overlay > :global(.panel) {
    overflow: visible;
  }
  .filter-group--overlay > :global(.panel > .panel-content) {
    position: relative;
  }
  .filter-group--overlay:not(.has-summary) > :global(.panel > .panel-content) {
    display: block;
    padding: 0;
  }
  .filter-group--overlay:not(.is-collapsed) .filter-group-summary {
    margin-bottom: 0;
  }
  .filter-group--overlay .filter-group-body {
    position: fixed;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
    max-height: min(70dvh, 40rem);
    overflow: auto;
    overscroll-behavior: contain;
    padding: var(--panel-padding);
    border: 1px solid var(--line);
    border-radius: 0 0 var(--panel-radius) var(--panel-radius);
    background: var(--panel-background);
    box-shadow: var(--shadow);
  }
  .filter-group-visibility {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .filter-group-visibility :global(.checkbox-field) {
    color: inherit;
  }
  .filter-group-toggle {
    order: -1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    align-self: center;
    flex: 0 0 var(--control-height-sm);
    width: var(--control-height-sm);
    height: var(--control-height-sm);
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: var(--control-border-width) solid var(--button-outline-border);
    border-radius: var(--control-radius);
    background: transparent;
    color: inherit;
    font: inherit;
  }
  .filter-group-toggle:hover {
    background: var(--button-hover-bg);
  }
  .filter-group-toggle:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: 2px;
  }
  .filter-group-body[hidden] {
    display: none;
  }
  .filter-group-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    min-width: 0;
  }
  .filter-group-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    color: var(--muted);
    font-size: var(--font-size-ui);
  }
  .filter-group-checkboxes {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 16px;
    margin-top: 12px;
    overflow-x: auto;
  }
  .filter-group-checkboxes :global(.filter-checkbox) {
    flex: 0 0 auto;
    white-space: nowrap;
  }
</style>
