<script lang="ts">
  let { quote, note = '', label = '' }: { quote: string; note?: string; label?: string } = $props();
</script>

<!-- Full-width navy pull quote with a signal-yellow rule, for a guiding principle. -->
<section class="marketing-quote" aria-label={label || undefined}>
  <figure>
    <span class="marketing-quote-rule" aria-hidden="true"></span>
    <blockquote>“{quote}”</blockquote>
    {#if note}<figcaption>{note}</figcaption>{/if}
  </figure>
</section>

<style>
  .marketing-quote {
    padding-block: var(--marketing-section-padding-sm);
    background: var(--marketing-navy);
    color: var(--marketing-navy-ink);
  }
  figure {
    width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter)));
    margin: 0 auto;
  }
  .marketing-quote-rule {
    display: block;
    width: var(--marketing-accent-rule-width);
    height: var(--marketing-accent-rule-height);
    margin-bottom: var(--space-6);
    background: var(--signal);
  }
  blockquote {
    max-width: 1000px;
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-quote);
    line-height: var(--marketing-line-height-quote);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
    text-wrap: balance;
  }
  figcaption {
    max-width: 800px;
    margin-top: var(--space-5);
    color: var(--marketing-navy-muted);
    font-size: var(--font-size-lead);
    line-height: var(--line-height-lead);
  }
</style>
