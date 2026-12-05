<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import BrandMark from './BrandMark.svelte';
  import Icon from './Icon.svelte';
  /**
   * Framed app window for marketing previews of the real product: a title bar with the
   * Corridora mark and breadcrumb, a static (inert) body cropped to its latest content,
   * and a live footer for the one real action (e.g. "Try Ask in the demo").
   */
  let {
    label,
    crumbs = [],
    caption = '',
    chrome = 'default',
    height = '',
    replay = false,
    scrollDelay = 1600,
    interactive = false,
    flush = false,
    meta,
    children,
    footer,
  }: {
    /** Accessible name of the preview figure. */
    label: string;
    /** Breadcrumb trail in the title bar; the last crumb is the current page. */
    crumbs?: readonly string[];
    /** Caption under the frame, e.g. "Illustrative workflow · sample data". */
    caption?: string;
    /** Brand title bar leaves the enclosed example in its own theme. */
    chrome?: 'default' | 'brand';
    /**
     * Body height (CSS length). Taller content opens at the top and then scrolls through to its
     * last turn, like a live chat following new messages (static, top-anchored with reduced motion or no JS).
     */
    height?: string;
    /** When the scroll-through starts (ms), so the first turns can arrive before it. */
    scrollDelay?: number;
    /** Replay the content's entrance motion the first time the window scrolls into view. */
    replay?: boolean;
    /** Live body (not inert): for previews the visitor drives themselves, e.g. a step walkthrough. */
    interactive?: boolean;
    /** Body without padding, for content that runs edge to edge (split panes). */
    flush?: boolean;
    /** Live controls on the right of the title bar (not inert). */
    meta?: Snippet;
    /** Static product content: rendered inert, so nothing inside can be focused or clicked. */
    children: Snippet;
    /** Live footer row, e.g. a link into the demo. */
    footer?: Snippet;
  } = $props();

  let frame = $state<HTMLElement>();
  // Scroll the cropped body through to its last turn once the first turns have arrived (the sticky composer stays put).
  // `active` is false while a replaying preview waits off screen; the scroll starts when it turns true.
  function scrollThrough(node: HTMLElement, active: boolean) {
    const body = node.parentElement;
    if (!height || !body || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    body.scrollTop = 0;
    let frameId = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (timer) return;
      timer = setTimeout(() => {
        const from = body.scrollTop, distance = body.scrollHeight - body.clientHeight - from, began = performance.now(), duration = 1300;
        const step = (now: number) => {
          const t = Math.min(1, (now - began) / duration), eased = 1 - Math.pow(1 - t, 3);
          body.scrollTop = from + distance * eased;
          if (t < 1) frameId = requestAnimationFrame(step);
        };
        frameId = requestAnimationFrame(step);
      }, scrollDelay);
    };
    if (active) start();
    return { update: (next: boolean) => { if (next) start(); }, destroy: () => { clearTimeout(timer); cancelAnimationFrame(frameId); } };
  }
  // Replay: a preview that loads off screen restarts its entrance from the first frame and holds it
  // (animations paused, scroll-through not started) until it scrolls into view, so it plays where it is seen.
  let run = $state(0);
  let waiting = $state(false);
  onMount(() => {
    if (!replay || !frame || !('IntersectionObserver' in window)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Already in view at load (a quarter or more on screen, the same threshold that starts it): play in place.
    const rect = frame.getBoundingClientRect();
    if (Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0) >= rect.height * 0.25) return;
    waiting = true;
    run += 1;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      waiting = false;
      observer.disconnect();
    }, { threshold: 0.25 });
    observer.observe(frame);
    return () => observer.disconnect();
  });
</script>

<figure class="product-window" aria-label={label}>
  <div class="frame" bind:this={frame}>
    <div class="bar" data-tone={chrome}>
      <span class="mark" aria-hidden="true"><BrandMark size="var(--space-5)" /></span>
      {#if crumbs.length}
        <ol class="crumbs">
          {#each crumbs as crumb, index}
            <li aria-current={index === crumbs.length - 1 ? 'page' : undefined}>
              {#if index > 0}<Icon name="chevron" size={12} />{/if}<span>{crumb}</span>
            </li>
          {/each}
        </ol>
      {/if}
      {#if meta}<div class="meta">{@render meta()}</div>{/if}
    </div>
    <div class="body" class:cropped={!!height} class:flush class:interactive style:--product-window-height={height || undefined} inert={!interactive}>
      {#key run}<div class="content" class:waiting use:scrollThrough={!waiting}>{@render children()}</div>{/key}
    </div>
    {#if footer}<div class="footer">{@render footer()}</div>{/if}
  </div>
  {#if caption}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
  .product-window {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
    margin: 0;
    container-type: inline-size;
    /* Scripted previews read slower than the live app: a calmer stagger between answer blocks. */
    --delay-message-stagger: calc(var(--duration-message) * 0.6);
  }
  .frame {
    display: grid;
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--product-window-border);
    border-radius: var(--radius-xl);
    background: var(--product-window-bg);
    box-shadow: var(--product-window-shadow);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--line);
    background: var(--product-window-chrome);
    box-shadow: var(--product-window-highlight);
  }
  .bar[data-tone='brand'] {
    --ink: var(--marketing-navy-ink);
    --muted: var(--marketing-navy-muted);
    background: var(--marketing-navy);
    border-bottom-color: var(--marketing-navy-line);
  }
  .mark { display: block; flex: none; }
  .crumbs {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--muted);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .crumbs li { display: inline-flex; flex: none; align-items: center; gap: var(--space-1); min-width: 0; white-space: nowrap; }
  .crumbs li:last-child { flex: 0 1 auto; }
  .crumbs li[aria-current='page'] { overflow: hidden; color: var(--ink); font-weight: var(--font-weight-label); }
  .crumbs li[aria-current='page'] span { overflow: hidden; text-overflow: ellipsis; }
  .meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-inline-start: auto;
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .body {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: var(--space-5) var(--space-5) 0;
    user-select: none;
  }
  .body.flush { padding: 0; }
  .body.interactive { user-select: auto; }
  /* Cropped to the key moment: the conversation opens at the question, then scrolls through to the latest turn. */
  .body.cropped {
    height: var(--product-window-height);
    overflow: hidden;
    mask-image: linear-gradient(to bottom, transparent, var(--ink) var(--space-5));
  }
  .content { display: grid; flex: none; min-width: 0; }
  .content.waiting :global(*) { animation-play-state: paused; }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-5);
    border-top: 1px solid var(--line);
    background: var(--product-window-chrome);
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
  }
  figcaption {
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
  }
  @container (max-width: 480px) {
    .bar { padding-inline: var(--space-3); }
    .crumbs li:not(:last-child), .crumbs li:last-child :global(svg) { display: none; }
    .body:not(.flush) { padding: var(--space-4) var(--space-3) 0; }
    .footer { padding-inline: var(--space-3); }
  }
</style>
