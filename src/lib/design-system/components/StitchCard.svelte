<script lang="ts">
  import type { Snippet } from 'svelte';
  import { stitchAuthor, type Stitch } from '../threads.js';
  import { useDateFormatting } from '../date-format-context.js';
  import InlineDetails from './InlineDetails.svelte';
  import DataTable from './DataTable.svelte';
  let {stitch, children, showContext=true,reopenHref,canEdit=true}:{stitch:Stitch;children?:Snippet;showContext?:boolean;reopenHref?:string|null;canEdit?:boolean}=$props();
  const dates=useDateFormatting();
</script>
<article class="stitch-card" aria-label={`Stitch ${stitch.timeline_order}`}>
  <header><span class="order">{stitch.timeline_order}</span><div><h4>{typeof stitch.snapshot.title==='string'&&stitch.snapshot.title?stitch.snapshot.title:`Stitch ${stitch.timeline_order}`}</h4>
    <span class="author">{stitchAuthor(stitch)} · <time datetime={stitch.created_at}>{dates.fmtTime(stitch.created_at)}</time></span></div>
    {#if stitch.hidden}<span class="hidden-badge">Hidden in your default view</span>{/if}
  </header>
  {#if stitch.notes}<p class="notes">{stitch.notes}</p>{:else}<p class="no-notes">No notes added.</p>{/if}
  {#if reopenHref}<a href={reopenHref}>Open captured context</a>{/if}
  {#if stitch.attachments.length}
    <div class="attachments">
      <DataTable rows={stitch.attachments} label="Stitch attachments" showControls={false} showPagination={false}
        rowKey={attachment => `${attachment.type}:${attachment.id}`} rowLabel={attachment => attachment.label || attachment.id}
        columns={[{ key: 'type', label: 'Type' }, { key: 'label', label: 'Attachment', format: (_, attachment) => attachment.label || attachment.id }, { key: 'id', label: 'ID' }]}/>
    </div>
  {/if}
  {#if showContext && Object.keys(stitch.snapshot).length}<details><summary>Captured context</summary><InlineDetails title="Stitch snapshot" data={stitch.snapshot}/></details>{/if}
  {#if children}<div class="stitch-extension">{@render children()}</div>{/if}
</article>
<style>
  .stitch-card {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 14px;
    color: var(--ink);
    min-width: 0;
  }
  header {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    flex-wrap: wrap;
  }
  .order {
    display: grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    padding: 0 4px;
    border: 1px solid var(--line);
    border-radius: 50%;
    font-size: 11px;
    color: var(--muted);
  }
  header > div {
    flex: 1;
    min-width: 100px;
  }
  h4 {
    font-size: 11px;
    font-weight: 500;
    margin: 0 0 4px;
    overflow-wrap: anywhere;
  }
  .author {
    font-size: 11px;
    color: var(--muted);
  }
  .hidden-badge {
    font-size: 11px;
    color: var(--muted);
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 3px 5px;
  }
  .notes {
    font-size: 11px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.7;
    margin: 13px 0;
  }
  .no-notes {
    font-size: 11px;
    color: var(--muted);
    margin: 13px 0;
  }
  .attachments {
    min-width: 0;
    margin: 10px 0;
  }
  summary {
    cursor: pointer;
    color: var(--muted);
    font-size: 11px;
  }
  details :global(.inline-details) {
    margin-top: 10px;
  }
</style>
