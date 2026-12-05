<script lang="ts">
  import BrandMark from './BrandMark.svelte';
  import type { Snippet } from 'svelte';
  let { label = 'Conversation', heading = '', intro = '', contained = false, children, empty, composer, toolbar }: {
    label?: string; heading?: string; intro?: string;
    /** Scroll messages above an in-flow composer within a height-constrained parent. */
    contained?: boolean;
    children?: Snippet; empty?: Snippet; composer?: Snippet; toolbar?: Snippet;
  } = $props();
  let dockHeight = $state(0);
  let scrollArea = $state<HTMLDivElement>();
  let viewportHeight = $state(0);
  let contentHeight = $state(0);
  let followingLatest = $state(true);
  function rememberScroll() {
    if (scrollArea) followingLatest = scrollArea.scrollHeight - scrollArea.clientHeight - scrollArea.scrollTop <= 2;
  }
  $effect(() => {
    viewportHeight;
    contentHeight;
    if (contained && children && followingLatest && scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
  });
</script>

<section class="chat-thread" class:contained aria-label={label} style:--chat-composer-height={composer && !contained ? `${dockHeight}px` : undefined}>
  {#if toolbar}<div class="chat-toolbar">{@render toolbar()}</div>{/if}
  <div class="chat-scroll" bind:this={scrollArea} bind:clientHeight={viewportHeight} onscroll={rememberScroll}
    tabindex={contained ? 0 : undefined} role={contained ? 'region' : undefined} aria-label={contained ? `${label} history` : undefined}>
    <div class="chat-column" bind:clientHeight={contentHeight}>
      {#if children}
        <ol class="chat-messages" aria-label={`${label} messages`}>{@render children()}</ol>
      {:else}
        <div class="chat-empty">
          <span class="chat-mark"><BrandMark/></span>
          {#if heading}<h2>{heading}</h2>{/if}
          {#if intro}<p>{intro}</p>{/if}
          {#if empty}<div class="chat-suggestions">{@render empty()}</div>{/if}
        </div>
      {/if}
    </div>
  </div>
  {#if composer}<div class="chat-composer-dock" bind:clientHeight={dockHeight}><div class="chat-column">{@render composer()}</div></div>{/if}
</section>

<style>
  .chat-thread {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
    min-height: 100%;
    color: var(--ink);
  }
  .chat-thread.contained {
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }
  .chat-scroll { min-width: 0; }
  .contained > .chat-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
  }
  .chat-toolbar,
  .chat-column {
    width: 100%;
    max-width: 760px;
    margin-inline: auto;
    min-width: 0;
  }
  .chat-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
  }
  /* Keyboard focus and in-page jumps scroll content clear of the sticky composer, never behind it. */
  .chat-scroll :global(:is(a, button, input, select, textarea, summary, [tabindex])) {
    scroll-margin-block-end: var(--chat-composer-height, 0px);
  }
  .chat-messages {
    display: grid;
    gap: var(--space-6);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .chat-empty {
    display: grid;
    justify-items: center;
    gap: var(--space-3);
    padding-block: var(--space-10) var(--space-6);
    text-align: center;
  }
  .chat-mark { display: block; }
  .chat-empty h2 {
    margin: 0;
    font-family: var(--font-display, var(--font-sans));
    font-weight: var(--display-weight, var(--font-weight-label));
    font-size: var(--font-size-display-sm, var(--font-size-title));
    line-height: var(--line-height-display-sm, var(--line-height-title));
    color: var(--ink);
  }
  .chat-empty p {
    margin: 0;
    max-width: 52ch;
    color: var(--muted);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .chat-suggestions {
    width: 100%;
    margin-top: var(--space-4);
    text-align: start;
  }
  .chat-composer-dock {
    position: sticky;
    bottom: 0;
    z-index: 2;
    margin-top: auto;
    padding-block: var(--space-3) var(--space-4);
    background: linear-gradient(to bottom, transparent, var(--bg) var(--space-4));
  }
  .contained > .chat-toolbar { flex-shrink: 0; }
  .contained > .chat-composer-dock {
    position: static;
    flex-shrink: 0;
    max-height: 60%;
    overflow-y: auto;
    margin-top: 0;
    box-sizing: border-box;
  }
</style>
