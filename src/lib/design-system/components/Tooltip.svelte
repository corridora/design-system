<script lang="ts">
  import { onDestroy, onMount, tick, type Snippet } from 'svelte';
  import { sanitizeTooltipHtml, type TooltipTriggerProps } from '../tooltip.js';

  let { content, header, footer, html = false, label = 'More information',
    placement = 'bottom', open = $bindable(false), disabled = false, overflowOnly = false, trigger,
    id: suppliedId, anchorElement }: {
    content: string | Snippet;
    header?: string | Snippet;
    footer?: string | Snippet;
    html?: boolean;
    label?: string;
    placement?: 'top' | 'bottom';
    open?: boolean;
    disabled?: boolean;
    /** Only show when the custom trigger's text is clipped. */
    overflowOnly?: boolean;
    trigger?: Snippet<[TooltipTriggerProps]>;
    id?: string;
    /** A chart can share one popup across its hovered or focused marks. */
    anchorElement?: Element | null;
  } = $props();

  const instanceId = $props.id();
  const id = $derived(suppliedId ?? `${instanceId}-tooltip`);
  let anchor = $state<HTMLSpanElement>();
  let popup = $state<HTMLSpanElement>();
  let mounted = $state(false);
  let overflowing = $state(false);
  let focused = false;
  let pinned = false;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const enabled = $derived(!disabled && (!overflowOnly || overflowing));
  const visible = $derived(mounted && open && enabled && anchorElement !== null);
  const safeHtml = $derived(typeof content === 'string' && html ? sanitizeTooltipHtml(content) : '');
  onMount(() => { mounted = true; });

  function measureOverflow() {
    const target = anchor?.firstElementChild;
    overflowing = target instanceof HTMLElement && target !== popup &&
      (target.scrollWidth > target.clientWidth || target.scrollHeight > target.clientHeight);
  }

  $effect(() => {
    if (!mounted || !overflowOnly || !anchor) return;
    const target = anchor.firstElementChild;
    if (!(target instanceof HTMLElement)) return;
    measureOverflow();
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measureOverflow);
    const mutation = new MutationObserver(measureOverflow);
    resize?.observe(target);
    mutation.observe(target, { childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', measureOverflow);
    return () => {
      resize?.disconnect();
      mutation.disconnect();
      window.removeEventListener('resize', measureOverflow);
    };
  });

  function cancelClose() {
    if (closeTimer !== undefined) clearTimeout(closeTimer);
    closeTimer = undefined;
  }
  function close() {
    cancelClose();
    open = false;
    pinned = false;
  }
  function enter() {
    if (overflowOnly) measureOverflow();
    if (!enabled) return;
    cancelClose();
    open = true;
  }
  function leave() {
    cancelClose();
    if (!focused && !pinned) closeTimer = setTimeout(close, 120);
  }
  function blur(event: FocusEvent) {
    focused = false;
    if (event.relatedTarget instanceof Node && popup?.contains(event.relatedTarget)) return;
    close();
  }
  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  function outside(event: PointerEvent) {
    if (open && event.target instanceof Node && !anchor?.contains(event.target) && !anchorElement?.contains(event.target)) close();
  }
  function position() {
    if (!visible || !anchor || !popup) return;
    const target = (anchorElement ?? anchor).getBoundingClientRect();
    const bounds = popup.getBoundingClientRect();
    const below = Math.max(0, window.innerHeight - target.bottom - 16);
    const above = Math.max(0, target.top - 16);
    const preferred = placement === 'top' ? above : below;
    const alternative = placement === 'top' ? below : above;
    const flip = preferred < bounds.height && alternative > preferred;
    const top = flip ? placement !== 'top' : placement === 'top';
    popup.style.maxHeight = `${Math.max(0, top ? above : below)}px`;
    popup.style.left = `${Math.max(8, Math.min(target.left, window.innerWidth - bounds.width - 8))}px`;
    popup.style.top = `${top ? Math.max(8, target.top - popup.getBoundingClientRect().height - 8) : target.bottom + 8}px`;
  }

  const triggerProps = $derived<TooltipTriggerProps>({
    'aria-describedby': !overflowOnly || overflowing ? id : undefined,
    'aria-expanded': visible,
    disabled,
    onpointerenter: enter,
    onpointerleave: leave,
    onfocus: () => { focused = true; enter(); },
    onblur: blur,
    onclick: () => {
      if (overflowOnly) measureOverflow();
      if (!enabled) return;
      cancelClose(); pinned = !pinned; open = pinned;
    },
    onkeydown: escape,
  });

  $effect(() => { if (!enabled) close(); });
  $effect(() => {
    if (!visible || !popup || !anchor) return;
    header; content; footer; html; placement;
    const panel = popup, target = anchorElement ?? anchor;
    let active = true;
    void tick().then(() => {
      if (!active || !panel.isConnected) return;
      panel.showPopover?.();
      position();
    });
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(position);
    observer?.observe(target);
    observer?.observe(panel);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      if (panel.matches(':popover-open')) panel.hidePopover?.();
    };
  });
  onDestroy(cancelClose);
</script>

<svelte:window onpointerdown={outside} onkeydown={escape}/>
<span class="cx-tooltip" class:overflow-only={overflowOnly && overflowing} class:external-anchor={anchorElement !== undefined} bind:this={anchor}>
  {#if trigger}{@render trigger(triggerProps)}
  {:else}<button type="button" class="cx-tooltip-trigger" aria-label={label} {...triggerProps}>?</button>{/if}
  <span class="cx-tooltip-popup" id={id} role="tooltip" popover="manual" hidden={!visible} bind:this={popup}
    onpointerenter={enter} onpointerleave={leave}
    onfocusin={() => { focused = true; enter(); }}
    onfocusout={event => { if (!(event.relatedTarget instanceof Node) || !anchor?.contains(event.relatedTarget)) { focused = false; close(); } }}>
    {#if mounted}
      {#if header}<span class="cx-tooltip-header">{#if typeof header === 'string'}{header}{:else}{@render header()}{/if}</span>{/if}
      <span class="cx-tooltip-body" class:is-html={html}>
        {#if typeof content !== 'string'}{@render content()}
        {:else if html}{@html safeHtml}
        {:else}{content}{/if}
      </span>
      {#if footer}<span class="cx-tooltip-footer">{#if typeof footer === 'string'}{footer}{:else}{@render footer()}{/if}</span>{/if}
    {/if}
  </span>
</span>

<style>
  .cx-tooltip.external-anchor {display:contents;}
  .cx-tooltip.overflow-only > :global(:first-child) {
    cursor: inherit;
  }
</style>
