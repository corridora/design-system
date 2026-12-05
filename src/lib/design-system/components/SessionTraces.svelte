<script lang="ts">
  import DataTable from './DataTable.svelte';
  import type {Snippet} from 'svelte';
  type Trace={id:string;sessionId:string;service:string;duration?:number|null;spanCount?:number};
  let { sessionId, traces, onSelect, detail }: {
    sessionId: string;
    traces: Trace[];
    onSelect?:(trace:Trace)=>void;
    detail?:Snippet<[Trace]>;
  } = $props();
  const related = $derived(traces.filter(trace => trace.sessionId === sessionId));
</script>

<section>
  <h3>Traces for session {sessionId}</h3>
  <DataTable rows={related} label={`Traces for session ${sessionId}`}
    rowKey={trace => trace.id} rowLabel={trace => trace.id} showControls={false} showPagination={false} sortable={false} onRowSelect={onSelect} {detail}
    emptyLabel="No correlated traces for this session."
    columns={[
      { key: 'id', label: 'Trace ID' },
      { key: 'service', label: 'Service' },
      { key: 'spanCount', label: 'Spans', format: value => value==null?'Unavailable':String(value) },
      { key: 'duration', label: 'Duration', format: value => value==null?'Unavailable':`${value}ms` },
    ]}/>
</section>
