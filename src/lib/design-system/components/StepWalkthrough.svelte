<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import ProductWindow from './ProductWindow.svelte';
  import MarketingTextLink from './MarketingTextLink.svelte';
  import type { MarketingLink } from '../marketing.js';
  type Step = { title: string; description?: string };
  let {
    title,
    scope = '',
    steps,
    tabsLabel,
    selected = $bindable(0),
    panel,
    caption = '',
    link,
    autoAdvance = 0,
  }: {
    /** Name of the example shown in the window title bar, e.g. the Thread title. */
    title: string;
    /** Mono scope on the right of the title bar, e.g. "service · incident window". */
    scope?: string; steps: readonly Step[]; tabsLabel: string;
    /** Index of the open step. */
    selected?: number;
    /** Panel body for each step; every panel stays mounted so the board keeps its tallest height. */
    panel: Snippet<[Step, number]>;
    caption?: string; link?: MarketingLink;
    /**
     * Advance to the next step every N ms (0: off) while the board is on screen, with a progress line on the
     * open step. Pauses on hover or focus, stops for good once the visitor picks a step, off with reduced motion.
     */
    autoAdvance?: number;
  } = $props();
  const uid = $props.id();
  const tabId = (index: number) => `${uid}-tab-${index}`;
  const panelId = (index: number) => `${uid}-panel-${index}`;

  let root = $state<HTMLElement>();
  let tablist = $state<HTMLElement>();
  let autoplay = $state(false);
  let visible = $state(false);
  let hovered = $state(false);
  let focused = $state(false);
  const running = $derived(autoplay && visible && !hovered && !focused);

  onMount(() => {
    if (!autoAdvance || !root || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    autoplay = true;
    const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); }, { threshold: 0.4 });
    observer.observe(root);
    return () => observer.disconnect();
  });

  // Keep the open step in view in the horizontal step scroller (narrow screens) without moving the page.
  $effect(() => {
    const tab = tablist?.querySelector<HTMLElement>(`#${CSS.escape(tabId(selected))}`);
    if (!tablist || !tab || tablist.scrollWidth <= tablist.clientWidth) return;
    const left = tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2;
    tablist.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  function choose(index: number) {
    autoplay = false;
    selected = index;
  }
  function advance() {
    if (running) selected = (selected + 1) % steps.length;
  }
  function keydown(event: KeyboardEvent, index: number) {
    let next = index;
    if (['ArrowDown', 'ArrowRight'].includes(event.key)) next = (index + 1) % steps.length;
    else if (['ArrowUp', 'ArrowLeft'].includes(event.key)) next = (index - 1 + steps.length) % steps.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = steps.length - 1;
    else return;
    event.preventDefault();
    choose(next);
    document.getElementById(tabId(next))?.focus();
  }
</script>

<div class="step-walkthrough" bind:this={root}>
  <ProductWindow label={title} crumbs={[title]} chrome="brand" interactive flush>
    {#snippet meta()}{#if scope}<code class="walkthrough-scope">{scope}</code>{/if}{/snippet}
    <div class="walkthrough-layout" style:--step-advance={autoAdvance ? `${autoAdvance}ms` : undefined}
      role="presentation" onpointerenter={() => (hovered = true)} onpointerleave={() => (hovered = false)}
      onfocusin={() => (focused = true)} onfocusout={() => (focused = false)}>
      <div class="walkthrough-tabs" role="tablist" aria-label={tabsLabel} aria-orientation="horizontal" bind:this={tablist}>
        {#each steps as step, index}
          <button type="button" role="tab" id={tabId(index)} aria-controls={panelId(index)}
            aria-selected={selected === index} tabindex={selected === index ? 0 : -1}
            onclick={() => choose(index)} onkeydown={event => keydown(event, index)}>
            <span class="step-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span class="step-copy"><strong><span>{step.title}</span></strong>{#if step.description}<small>{step.description}</small>{/if}</span>
            {#if autoplay && selected === index}
              {#key selected}
                <span class="step-progress" class:running aria-hidden="true" onanimationend={advance}></span>
              {/key}
            {/if}
          </button>
        {/each}
      </div>
      <div class="walkthrough-panels">
        {#each steps as step, index}
          <div class="walkthrough-panel" id={panelId(index)} role="tabpanel" aria-labelledby={tabId(index)}
            tabindex="0" aria-hidden={selected !== index} inert={selected !== index} data-active={selected === index}>
            {@render panel(step, index)}
          </div>
        {/each}
      </div>
    </div>
  </ProductWindow>
  {#if caption || link}
    <div class="walkthrough-footer">
      {#if caption}<p>{caption}</p>{/if}
      {#if link}<MarketingTextLink href={link.href} label={link.label} size="small" />{/if}
    </div>
  {/if}
</div>

<style>
  /* Horizontal steps retain mounted evidence panels at their tallest height. */
  .step-walkthrough { display: grid; gap: var(--space-3); min-width: 0; }
  .walkthrough-scope { color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-meta); white-space: nowrap; }
  .walkthrough-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    background: var(--surface);
  }
  /* The step strip scrolls within the board instead of widening the page. */
  .walkthrough-tabs {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(calc(var(--space-10) * 5), 1fr);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
    scroll-padding-inline: var(--space-3);
    background: var(--surface-sunken);
    gap: var(--space-1);
    padding: var(--space-3);
    border-bottom: var(--control-border-width) solid var(--line);
  }
  .walkthrough-tabs button {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-3);
    align-content: start;
    align-items: start;
    overflow: hidden;
    padding: var(--space-4);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    font: inherit;
    text-align: left;
    cursor: pointer;
    scroll-snap-align: start;
    transition: background-color var(--duration-fast) var(--ease);
  }
  .walkthrough-tabs button:hover { background: var(--table-hover); }
  .walkthrough-tabs button[aria-selected='true'] { background: var(--surface); box-shadow: var(--shadow-xs); }
  .walkthrough-tabs button:focus-visible { outline: var(--control-focus-outline); outline-offset: calc(-1 * var(--control-focus-offset)); }
  .step-number {
    display: inline-grid;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    border: var(--control-border-width) solid var(--line-strong);
    border-radius: var(--radius-sm);
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    transition: background-color var(--duration-fast) var(--ease), color var(--duration-fast) var(--ease), border-color var(--duration-fast) var(--ease);
  }
  /* Selected: the number inverts (ink fill), readable in both themes. */
  button[aria-selected='true'] .step-number { background: var(--ink); border-color: var(--ink); color: var(--surface); }
  .step-copy { display: grid; gap: var(--space-1); }
  .step-copy strong { color: var(--ink); font-size: var(--font-size-control); font-weight: 600; line-height: var(--line-height-control); }
  /* The open step is the active investigation: the highlighter draws under its title. */
  .step-copy strong span {
    background: linear-gradient(var(--marketing-swipe), var(--marketing-swipe)) no-repeat 0 92% / 0% 42%;
    -webkit-box-decoration-break: clone; box-decoration-break: clone;
    transition: background-size var(--marketing-swipe-duration) var(--marketing-ease);
  }
  button[aria-selected='true'] .step-copy strong span { background-size: 100% 42%; }
  .step-copy small { font-size: var(--font-size-ui); line-height: var(--line-height-small); }
  /* Auto-advance progress: a hairline filling along the open step; its end advances to the next step. */
  .step-progress {
    position: absolute;
    inset: auto 0 0;
    height: var(--marketing-step-progress-height);
    background: var(--selected-ink);
    opacity: 0.5;
    transform: scaleX(0);
    transform-origin: left;
    animation: step-progress var(--step-advance) linear forwards paused;
  }
  .step-progress.running { animation-play-state: running; }
  @keyframes step-progress { to { transform: scaleX(1); } }
  .walkthrough-panels { display: grid; padding: var(--space-8); }
  .walkthrough-panel {
    grid-area: 1 / 1;
    transition:
      opacity var(--marketing-panel-duration) var(--marketing-ease),
      transform var(--marketing-panel-duration) var(--marketing-ease),
      visibility 0s linear 0s;
  }
  .walkthrough-panel[data-active='false'] {
    visibility: hidden;
    opacity: 0;
    transform: translateY(var(--space-2));
    transition:
      opacity var(--marketing-panel-duration) var(--marketing-ease),
      transform var(--marketing-panel-duration) var(--marketing-ease),
      visibility 0s linear var(--marketing-panel-duration);
  }
  .walkthrough-panel:focus-visible { outline: var(--control-focus-outline); outline-offset: var(--control-focus-offset); }
  .walkthrough-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  .walkthrough-footer p { margin: 0; }
  @media (prefers-reduced-motion: reduce) {
    .walkthrough-panel, .walkthrough-panel[data-active='false'], .walkthrough-tabs button, .step-number, .step-copy strong span { transition: none; }
    .walkthrough-panel[data-active='false'] { transform: none; }
    .step-progress { display: none; }
  }
  @media (max-width: 860px) {
    .walkthrough-tabs { grid-auto-columns: minmax(calc(var(--space-10) * 5), 75%); }
    .walkthrough-tabs button { padding: var(--space-3); }
    .walkthrough-panels { padding: var(--space-5); }
    .walkthrough-scope { display: none; }
  }
</style>
