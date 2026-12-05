<script lang="ts">
  import ButtonGroup from './ButtonGroup.svelte';
  import {useRequestActivity,WAIT_FOR_DATA} from '../request-activity.svelte.js';
  const activity=useRequestActivity();
  let {busy=false,disabled=false,submitLabel='Save',busyLabel='Saving…',reset=true,message='',error=''}:{busy?:boolean;disabled?:boolean;submitLabel?:string;busyLabel?:string;reset?:boolean;message?:string;error?:string}=$props();
</script>
<div class="form-actions">
  <ButtonGroup label="Form actions" align="start">
    <button type="submit" class="save" data-tone="primary" data-backend-control disabled={disabled||busy||!!activity?.busy} title={activity?.busy?WAIT_FOR_DATA:undefined} aria-busy={busy||undefined}>{busy?busyLabel:submitLabel}</button>
    {#if reset}<button type="reset" disabled={disabled||busy}>Reset</button>{/if}
    {#if error}<span role="alert" class="error">{error}</span>{:else if message}<span role="status">{message}</span>{/if}
  </ButtonGroup>
</div>
<style>
  .form-actions {
    margin-top: 14px;
  }
  span {
    font-size: 11px;
    color: var(--theme-success);
  }
  .error {
    color: var(--theme-danger);
  }
</style>
