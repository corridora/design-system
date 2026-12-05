<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { children, type = 'button', tone = 'neutral', ...attrs }:
    HTMLButtonAttributes & { children: Snippet; tone?: 'neutral' | 'primary' | 'danger' } = $props();
</script>

<button {type} data-tone={tone} {...attrs}>{@render children()}</button>
