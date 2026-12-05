<script lang="ts">
  // The Corridora wordmark from the brand pack (logo/corridora-wordmark.svg and -reversed.svg), drawn inline
  // with tokens so it follows the theme with no image swap: C in --wordmark-accent (always signal yellow) and
  // --wordmark-ink letters (brand navy in light themes, white in dark themes).
  let { label = 'Corridora', class: className = '', draw = false }: {
    label?: string; class?: string;
    /** Draw the C once when the wordmark first renders (marketing header). */
    draw?: boolean;
  } = $props();
</script>

<svg class={['wordmark', className]} viewBox="0 0 356 64" width="356" height="64" role="img" aria-label={label}>
  <g fill="none" stroke-width="8" stroke-linejoin="round">
    <path class={{ draw }} pathLength="1" d="M44 8H14A10 10 0 0 0 4 18V46A10 10 0 0 0 14 56H44" stroke="var(--wordmark-accent)"/>
    <g stroke="var(--wordmark-ink)">
      <rect x="55" y="28" width="28" height="28" rx="8"/>
      <path d="M98 60V36A8 8 0 0 1 106 28H122"/>
      <path d="M133 60V36A8 8 0 0 1 141 28H157"/>
      <path d="M168 28V60"/>
      <path d="M215 4V60M215 28H191A8 8 0 0 0 183 36V48A8 8 0 0 0 191 56H215"/>
      <rect x="230" y="28" width="28" height="28" rx="8"/>
      <path d="M273 60V36A8 8 0 0 1 281 28H297"/>
      <path d="M308 28H328A8 8 0 0 1 336 36V60M336 42H315A7 7 0 0 0 315 56H336"/>
    </g>
    <g fill="var(--wordmark-ink)" stroke="none"><rect x="164" y="10" width="8" height="8" rx="1"/><rect x="347" y="52" width="8" height="8" rx="1"/></g>
  </g>
</svg>

<style>
  .wordmark { display: block; flex: none; height: auto; }
  /* The C draws itself once, like the pen stroke of the highlighter. */
  .draw { stroke-dasharray: 1; animation: wordmark-draw var(--marketing-mark-draw-duration) var(--marketing-ease) both; }
  @keyframes wordmark-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @media (prefers-reduced-motion: reduce) { .draw { animation: none; } }
</style>
