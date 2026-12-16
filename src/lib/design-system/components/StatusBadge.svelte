<script lang="ts">
  import type { Tone } from "../types.js";
  import Tooltip from './Tooltip.svelte';
  let {
    tone = "neutral",
    label,
    dot = true,
    progress = false,
    collapsed = false,
  }: {
    tone?: Tone;
    label: string;
    dot?: boolean;
    progress?: boolean;
    /** Keep the status color and expose the full label in a keyboard-accessible tooltip. */
    collapsed?: boolean;
  } = $props();
</script>

{#snippet content()}
  {#if dot || collapsed}<span class="badge-dot" aria-hidden="true"></span>{/if}<span class="badge-label">{label}</span>
{/snippet}

{#if collapsed}
  <Tooltip content={label} label={label}>
    {#snippet trigger(props)}
      <button type="button" class={`badge collapsed ${tone}`} class:progress aria-label={label} {...props}>
        {@render content()}
      </button>
    {/snippet}
  </Tooltip>
{:else}
  <span class={`badge ${tone}`} class:progress>{@render content()}</span>
{/if}

<style>
  .collapsed {
    width: var(--badge-height);
    min-width: var(--badge-height);
    min-height: 0;
    padding: 0;
    gap: 0;
    justify-content: center;
    box-shadow: none;
  }
  .collapsed .badge-label {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
  .progress {
    animation: progress-animation 2s infinite;
  }
  @keyframes progress-animation {
    0%, 100% {
      filter: brightness(1);
    }

    50% {
      filter: brightness(.85);
    }
  }
</style>
