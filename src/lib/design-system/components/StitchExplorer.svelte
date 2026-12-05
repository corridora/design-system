<script lang="ts">
  import { threadRequest, filterStitches, stitchAuthor, type Thread, type Stitch } from '../threads.js';
  import DataTable from './DataTable.svelte';
  import { useDateFormatting } from '../date-format-context.js';
  import Filter from './Filter.svelte';
  import StitchCard from './StitchCard.svelte';
  let {thread=null,revision=0,requestThread=threadRequest,controlled=false,stitches:suppliedStitches,loading:suppliedLoading=false,error:suppliedError='',includeHidden=true,canEdit=true,contextHref,onRefresh}:
    {thread?:Thread|null;revision?:number;requestThread?:typeof threadRequest;controlled?:boolean;stitches?:Stitch[];loading?:boolean;error?:string;includeHidden?:boolean;canEdit?:boolean;contextHref?:(snapshot:Record<string,unknown>)=>string|null;onRefresh?:()=>void}=$props();
  let remoteStitches=$state<Stitch[]>([]), remoteLoading=$state(false), remoteError=$state(''), query=$state(''), refresh=$state(0);
  const stitches=$derived(suppliedStitches??remoteStitches),loading=$derived(controlled?suppliedLoading:remoteLoading),error=$derived(controlled?suppliedError:remoteError);
  const filtered=$derived(filterStitches(stitches,query));
  const rows = $derived(filtered.map(stitch => ({
    ...stitch,
    title: typeof stitch.snapshot.title === 'string' && stitch.snapshot.title ? stitch.snapshot.title : `Stitch ${stitch.timeline_order}`,
    author: stitchAuthor(stitch),
  })));
  const dates = useDateFormatting();
  $effect(()=>{
    const id=thread?.id;revision;refresh;
    remoteStitches=[];remoteError='';remoteLoading=false;
    if(controlled || suppliedStitches!==undefined || !id)return;
    const request=new AbortController();remoteLoading=true;
    void requestThread<{stitches:Stitch[]}>(`threads/${encodeURIComponent(id)}/stitches`,{signal:request.signal,query:new URLSearchParams({include_hidden:'true'})})
      .then(data=>{if(!request.signal.aborted){if(!Array.isArray(data.stitches)||data.stitches.some(stitch=>stitch.thread_id!==id))throw new Error('Invalid stitch list for this thread.');remoteStitches=data.stitches;}})
      .catch(reason=>{if(!request.signal.aborted)remoteError=reason instanceof Error?reason.message:'Could not load stitches.';})
      .finally(()=>{if(!request.signal.aborted)remoteLoading=false;});
    return()=>request.abort();
  });
  $effect(()=>{thread?.id;query='';});
</script>
<section class="stitch-explorer" aria-label="All stitches in thread" aria-busy={loading}>
  <div class="toolbar"><div><h4>All stitches</h4><small>{thread?.title??'No thread selected'}{thread&&!loading&&!error?` · ${stitches.length.toLocaleString()} stitches`:''}</small></div>
    <button type="button" disabled={!thread||loading||(controlled&&!onRefresh)} onclick={()=>controlled?onRefresh?.():refresh++}>Refresh stitches</button>
  </div>
  {#if !thread}<p class="empty">Select a thread to view its stitches.</p>
  {:else if loading}<p class="empty" role="status">Loading stitches…</p>
  {:else if error}<p class="empty error" role="alert">{error} {#if !controlled||onRefresh}<button type="button" onclick={()=>controlled?onRefresh?.():refresh++}>Retry</button>{/if}</p>
  {:else if !stitches.length}<p class="empty">No stitches in this thread yet. Save a finding with notes to begin.</p>
  {:else}
    <Filter inputType="search" showLabel={false} label="Search stitches" placeholder="Search notes, titles, or authors…" bind:value={query}/>
    <p class="summary">{query?`${filtered.length} of ${stitches.length} stitches`:'Oldest to newest'} · {includeHidden?'Includes stitches hidden in this view':'Hidden stitches excluded'}</p>
    {#key JSON.stringify([thread.id, query])}
      <DataTable {rows} label="Stitches" pageSize={20} showControls={false} sortable={false}
        rowKey={stitch => stitch.id} rowLabel={stitch => `Stitch ${stitch.timeline_order}`}
        emptyLabel="No stitches match your search."
        columns={[
          { key: 'timeline_order', label: 'Order' },
          { key: 'title', label: 'Title' },
          { key: 'author', label: 'Author' },
          { key: 'notes', label: 'Notes', format: value => String(value ?? 'No notes added.') },
          { key: 'created_at', label: 'Created', format: (_, stitch) => dates.fmtTime(stitch.created_at) },
          { key: 'hidden', label: 'Visibility', format: (_, stitch) => stitch.hidden ? 'Hidden in your default view' : 'Visible' },
        ]}>
        {#snippet detail(stitch)}<StitchCard {stitch} {canEdit} reopenHref={contextHref?.(stitch.snapshot)}/>{/snippet}
      </DataTable>
    {/key}
  {/if}
</section>
<style>
  .stitch-explorer {
    min-width: 0;
    color: var(--ink);
    font-size: 11px;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }
  .toolbar h4 {
    font-size: 12px;
    font-weight: 500;
    margin: 0 0 5px;
  }
  .toolbar small {
    font-size: 11px;
    color: var(--muted);
  }
  button {
    padding: 5px 8px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button:focus-visible {
    outline: 2px solid var(--purple);
    outline-offset: 2px;
  }
  .summary {
    font-size: 11px;
    color: var(--muted);
    margin: 10px 0 14px;
  }
  .empty {
    padding: 28px 8px;
    text-align: center;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.7;
  }
  .error {
    color: var(--theme-danger);
  }
</style>
