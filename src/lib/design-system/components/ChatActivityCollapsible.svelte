<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import { Collapsible } from 'bits-ui';

  let { ref = $bindable(null), open = $bindable(false), class: className, ...restProps }:
    Collapsible.RootProps = $props();
</script>

<Collapsible.Root {...restProps} bind:ref bind:open data-slot="chat-activity-collapsible"
  class={['chat-activity-collapsible', className]}/>

<style>
  :global(.chat-activity-collapsible) {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
  }
</style>
