<script lang="ts">
  import { onDestroy } from 'svelte';
  import { threadRequest, type Thread, type Stitch } from '../threads.js';
  import TextField from './TextField.svelte';
  import FormField from './FormField.svelte';
  import FormActions from './FormActions.svelte';
  import InlineDetails from './InlineDetails.svelte';
  import type {Action} from 'svelte/action';
  let { thread=null, snapshot, disabled=false, busy=$bindable(false), onSaved, requestThread=threadRequest,canEdit=true,sanitizeSnapshot,
    action,organizationId='',values,feedbackError='',feedbackMessage='',formEnhancer,resetKey=0 }:
    {thread?:Thread|null;snapshot?:Record<string,unknown>;disabled?:boolean;busy?:boolean;onSaved?:(stitch:Stitch)=>void;requestThread?:typeof threadRequest;canEdit?:boolean;sanitizeSnapshot?:(snapshot:Record<string,unknown>)=>Record<string,unknown>;
      action?:string;organizationId?:string;values?:{title:string;notes:string;snapshot:string};feedbackError?:string;feedbackMessage?:string;formEnhancer?:Action<HTMLFormElement>;resetKey?:number}=$props();
  const uid=$props.id();
  let title=$state(''), notes=$state(''), includeContext=$state(true), error=$state(''), message=$state('');
  let request:AbortController|undefined;
  const context=$derived.by(()=>{const value=includeContext&&snapshot?{...snapshot}:{};if(title.trim())value.title=title.trim();return value;});
  const payload=$derived.by(()=>{try{return {snapshot:sanitizeSnapshot?sanitizeSnapshot(context):context,error:''};}catch(cause){return {snapshot:{},error:cause instanceof Error?cause.message:'The observation snapshot is invalid.'};}});
  function enhanceForm(node:HTMLFormElement){return formEnhancer?.(node);}
  onDestroy(()=>request?.abort());
  $effect(()=>{thread?.id;error='';message='';});
  $effect(()=>{if(values){title=values.title;notes=values.notes;}});
  $effect(()=>{resetKey;if(resetKey){title='';notes='';}});
  async function save(event:SubmitEvent){
    if(action){if(!canEdit||disabled||payload.error){event.preventDefault();if(payload.error)error=payload.error;}return;}
    event.preventDefault();
    if(!thread||busy||disabled||!canEdit)return;
    const target=thread;
    if(!notes.trim()){error='Add notes describing this stitch.';return;}
    if(payload.error){error=payload.error;return;}
    request=new AbortController();busy=true;error='';message='';
    try{
      const result=await requestThread<{stitch:Stitch}>(`threads/${encodeURIComponent(target.id)}/stitches`,{body:{snapshot:payload.snapshot,notes},signal:request.signal});
      if(!result.stitch?.id||result.stitch.thread_id!==target.id)throw new Error('The save response did not identify a stitch in this thread. Refresh stitches before retrying.');
      message=`Stitch ${result.stitch.timeline_order} saved to ${target.title}.`;notes='';title='';
      onSaved?.(result.stitch);
    }catch(reason){if(!request.signal.aborted)error=reason instanceof Error?reason.message:'Could not save the stitch.';}
    finally{busy=false;}
  }
</script>
<form method="POST" {action} use:enhanceForm onsubmit={save} aria-label="Save stitch" class="stitch-form">
  {#if action}<input type="hidden" name="organization_id" value={organizationId}/><input type="hidden" name="snapshot" value={JSON.stringify(payload.snapshot)}/>{/if}
  <div class="destination">{#if thread}Saving to <b>{thread.title}</b>{:else}Select or create a thread to save a stitch.{/if}</div>
  <fieldset disabled={disabled||busy||!thread||!canEdit}>
    <TextField name="title" label="Stitch title" bind:value={title} maxlength={200} placeholder="Optional title"/>
    <FormField id={`${uid}-notes`} label="Notes" required hint="Describe the finding, why it matters, or what to investigate next.">
      <textarea id={`${uid}-notes`} name="notes" bind:value={notes} required maxlength={10_000} rows="5" placeholder="What did you find?" aria-describedby={`${uid}-notes-hint ${uid}-count`}></textarea>
      <small id={`${uid}-count`} class="count">{notes.length.toLocaleString()} / 10,000</small>
    </FormField>
    {#if snapshot}<label class="context-toggle"><input type="checkbox" bind:checked={includeContext}/>Include current observation context</label>
      {#if includeContext}<details><summary>Review captured context</summary><InlineDetails data={snapshot} title="Observation snapshot"/></details>{/if}
    {/if}
  </fieldset>
  {#if !canEdit}<p class="destination">This thread is read-only with your current access.</p>{/if}
  <FormActions {busy} disabled={disabled||!thread||!notes.trim()||!canEdit||!!payload.error} submitLabel="Save stitch" reset={false} message={feedbackMessage||message} error={feedbackError||error||payload.error}/>
</form>
<style>
  .stitch-form {
    color: var(--ink);
    font-size: 11px;
  }
  .destination {
    margin-bottom: 16px;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .destination b {
    color: var(--ink);
    font-weight: 500;
  }
  fieldset {
    display: grid;
    gap: 14px;
    border: 0;
    padding: 0;
    margin: 0;
    min-width: 0;
  }
  .count {
    font-size: 11px;
    color: var(--muted);
    text-align: right;
  }
  textarea {
    resize: vertical;
    min-height: 95px;
  }
  .context-toggle {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
  }
  input {
    accent-color: var(--purple);
  }
  summary {
    cursor: pointer;
    color: var(--muted);
    font-size: 11px;
  }
  details :global(.inline-details) {
    margin-top: 10px;
    padding: 10px;
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  fieldset:disabled {
    opacity: 0.6;
  }
</style>
