<script lang="ts">
  let { summary, description, open = $bindable(false) }: { summary: string; description: string; open?: boolean } = $props();
  let details: HTMLDetailsElement | undefined = $state();
  // Closes like a popover: on Escape, or when focus or a click lands outside.
  function close(event: Event) {
    if (!open || !details) return;
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return;
      open = false;
      details.querySelector('summary')?.focus();
    } else if (!details.contains(event.target as Node)) open = false;
  }
</script>

<svelte:document onclick={close} onkeydown={close} />

<details class="marketing-disclosure" bind:this={details} bind:open
  onfocusout={event => { if (!details?.contains(event.relatedTarget as Node | null)) open = false; }}>
  <summary>{summary}</summary>
  <p>{description}</p>
</details>

<style>
  /* Brand-pack .hp-faq. */
  .marketing-disclosure {
    width: 100%;
    border-top: var(--control-border-width) solid var(--line);
    border-bottom: var(--control-border-width) solid var(--line);
  }
  /* Scoped under the details class to win over the app's global details > summary panel styles. */
  .marketing-disclosure > summary {
    padding: var(--space-3) 0;
    border-bottom: 0;
    background: transparent;
    color: var(--ink);
    font-family: inherit;
    font-size: var(--font-size-control);
    font-weight: var(--font-weight-label);
    line-height: var(--line-height-control);
  }
  summary:focus-visible { outline: var(--control-focus-outline); outline-offset: var(--control-focus-offset); }
  p { margin: 0; padding-bottom: var(--space-4); color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
</style>
