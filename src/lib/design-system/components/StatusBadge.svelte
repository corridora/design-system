<script lang="ts">
  import type { Tone } from "../types.js";
  let {
    tone = "neutral",
    label,
    dot = true,
    progress = false,
  }: {
    tone?: Tone;
    label: string;
    dot?: boolean;
    progress?: boolean;
  } = $props();
</script>

<span
  class:good={tone === "good"}
  class:warning={tone === "warning"}
  class:critical={tone === "critical"}
  class:info={tone === "info"}
  class:progress
  class="badge"
>
  {#if dot}<span class="badge-dot"></span>{/if}{label}
</span>

<style>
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
