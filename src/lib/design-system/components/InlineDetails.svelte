<script lang="ts">
  import InlineDetailField from './InlineDetailField.svelte';
  import type { InlineContainer } from '../inline-detail.js';
  import type { Snippet } from 'svelte';
  let { data = {}, title = 'Details', fields }: { data?: InlineContainer; title?: string; fields?: Snippet } = $props();
  const entries = $derived(Array.isArray(data)
    ? Array.from(data, (value, index) => ({ name: `[${index}]`, value }))
    : Object.entries(data).map(([name, value]) => ({ name, value })));
</script>
<section class="inline-details" aria-label={title}>
  <h4>{title}</h4>
  <table class="inline-detail-table" aria-label={title}>
    <colgroup><col class="inline-detail-name-column"/><col/></colgroup>
    <tbody>
      {#if fields}{@render fields()}{:else}
        {#each entries as entry (entry.name)}
          <InlineDetailField name={entry.name} value={entry.value} ancestors={[data]}/>
        {:else}
          <tr><td colspan="2" class="inline-detail-empty">No details available.</td></tr>
        {/each}
      {/if}
    </tbody>
  </table>
</section>
