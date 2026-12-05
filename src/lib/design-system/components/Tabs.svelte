<script lang="ts" generics="T extends TabItem">
  import type { Snippet } from 'svelte';
  import type { TabItem } from '../tabs.js';

  let { tabs, value = $bindable(''), label = 'Tabs', idPrefix, panel, externalPanels = false, onchange }: {
    tabs: T[];
    value?: string;
    label?: string;
    idPrefix?: string;
    panel?: Snippet<[T]>;
    /** Link tabs to panels rendered elsewhere, such as a panel body beneath header tabs. */
    externalPanels?: boolean;
    onchange?: (value: string) => void;
  } = $props();

  const instanceId = $props.id();
  const prefix = $derived(idPrefix ?? instanceId);
  const enabled = $derived(tabs.filter(tab => !tab.disabled));
  const selected = $derived(enabled.find(tab => tab.id === value) ?? enabled[0]);
  const tabId = (id: string) => `${prefix}-tab-${encodeURIComponent(id)}`;
  const panelId = (id: string) => `${prefix}-panel-${encodeURIComponent(id)}`;

  function select(tab: T) {
    if (tab.disabled) return;
    value = tab.id;
    onchange?.(tab.id);
  }

  function keydown(event: KeyboardEvent, tab: T) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || !enabled.length) return;
    const index = enabled.findIndex(item => item.id === tab.id);
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % enabled.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + enabled.length) % enabled.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    else return;
    event.preventDefault();
    const target = enabled[next]!;
    select(target);
    const button = document.getElementById(tabId(target.id));
    button?.focus();
    button?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
</script>

<div class="cx-tabs">
  <div class="cx-tab-list" role="tablist" aria-label={label} aria-orientation="horizontal">
    {#each tabs as tab (tab.id)}
      <button type="button" class="cx-tab" class:is-selected={selected?.id === tab.id}
        id={tabId(tab.id)} role="tab" disabled={tab.disabled}
        aria-selected={selected?.id === tab.id} aria-controls={panel || externalPanels ? panelId(tab.id) : undefined}
        aria-label={tab.ariaLabel ?? tab.label} title={tab.ariaLabel ?? tab.label}
        tabindex={selected?.id === tab.id ? 0 : -1}
        onclick={() => select(tab)} onkeydown={event => keydown(event, tab)}>{tab.label}</button>
    {/each}
  </div>
  {#if panel}
    {#each tabs as tab (tab.id)}
      <div class="cx-tab-panel" id={panelId(tab.id)} role="tabpanel"
        aria-labelledby={tabId(tab.id)} tabindex="0" hidden={selected?.id !== tab.id}>
        {#if selected?.id === tab.id}{@render panel(tab)}{/if}
      </div>
    {/each}
  {/if}
</div>
