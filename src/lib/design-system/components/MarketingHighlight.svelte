<script lang="ts">
  // Hand-drawn highlighter stroke behind a phrase: ink density varies along the word,
  // heavier where the pen lands and lifts. Drawn with the signal token, no raster asset.
  let { text, appearance = 'marker', multiline = false }: { text: string; appearance?: 'marker' | 'text'; multiline?: boolean } = $props();
  const id = $props.id();
  // The stroke waits until the phrase is on screen, so a headline further down the page draws when it is read.
  let root = $state<HTMLElement>();
  let motion = $state<'armed' | 'drawn' | undefined>();
  $effect(() => {
    if (!root || !('IntersectionObserver' in window)) return;
    motion = 'armed';
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      motion = 'drawn';
    }, { threshold: 1 });
    observer.observe(root);
    return () => observer.disconnect();
  });
</script>

<span class="marketing-highlight" class:multiline data-appearance={appearance} data-motion={motion} bind:this={root}>{#if appearance === 'marker' && !multiline}<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-ink`} x1="0" x2="1">
        <stop offset="0" style:stop-color="var(--marketing-highlight-ink)" stop-opacity="1" />
        <stop offset=".05" style:stop-color="var(--marketing-highlight-ink)" stop-opacity=".78" />
        <stop offset=".32" style:stop-color="var(--marketing-highlight-ink)" stop-opacity=".9" />
        <stop offset=".55" style:stop-color="var(--marketing-highlight-ink)" stop-opacity=".74" />
        <stop offset=".8" style:stop-color="var(--marketing-highlight-ink)" stop-opacity=".86" />
        <stop offset=".96" style:stop-color="var(--marketing-highlight-ink)" stop-opacity=".72" />
        <stop offset="1" style:stop-color="var(--marketing-highlight-ink)" stop-opacity="1" />
      </linearGradient>
    </defs>
    <path fill={`url(#${id}-ink)`} d="M3 9 C30 6 62 8.5 96 6.8 S160 7.6 196 5.6 C199 12 199.5 26 197 34.5 C166 36.2 132 34.4 100 35.6 S38 34.6 4 36 C1 27 1.2 15 3 9 Z" />
    <path style:fill="var(--marketing-highlight-ink)" fill-opacity=".22" d="M6 27 C50 25.5 110 28 194 26 L195 33 C130 34.5 70 33 5 34.5 Z" />
  </svg>{/if}{text}</span>

<style>
  .marketing-highlight {
    position: relative;
    isolation: isolate;
    white-space: nowrap;
  }
  .marketing-highlight[data-appearance='text'] { color: var(--marketing-highlight-ink); }
  .marketing-highlight.multiline {
    white-space: normal;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .marketing-highlight.multiline[data-appearance='marker'] {
    background: linear-gradient(transparent 46%, var(--marketing-highlight-ink) 46%, var(--marketing-highlight-ink) 98%, transparent 98%);
  }
  svg {
    position: absolute;
    z-index: -1;
    left: -0.08em;
    right: -0.1em;
    top: 46%;
    bottom: 2%;
    width: calc(100% + 0.18em);
    height: 52%;
    transform: rotate(-0.6deg);
    pointer-events: none;
    opacity: var(--marketing-highlight-opacity);
    /* The pen draws the stroke left → right once the headline has risen in. */
    animation: marketing-highlight-draw var(--marketing-highlight-duration) var(--marketing-ease) both;
    animation-delay: var(--marketing-highlight-delay);
  }
  [data-motion='armed'] svg { animation-play-state: paused; }
  @keyframes marketing-highlight-draw {
    from { clip-path: inset(0 100% 0 0); }
    to { clip-path: inset(0 0 0 0); }
  }
  @media (prefers-reduced-motion: reduce) {
    svg { animation: none; }
  }
  @media (forced-colors: active) {
    .marketing-highlight { text-decoration: underline; }
    svg { display: none; }
  }
</style>
