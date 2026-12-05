<script lang="ts">
import { onDestroy } from "svelte";
import AuthForm from "./AuthForm.svelte";
let {
  accountLabel = "your current account",
  onSubmit,
  onSuccess,
  inline = false,
  action = '',
}: {
  accountLabel?: string;
  onSubmit?: (signal: AbortSignal) => Promise<unknown>;
  onSuccess?: () => void;
  inline?: boolean;
  action?: string;
} = $props();
let pending = $state(false);
let error = $state("");
let request: AbortController | undefined;
onDestroy(() => request?.abort());
async function submit(event: SubmitEvent) {
  if (!onSubmit) {
    if (!action) event.preventDefault();
    return;
  }
  event.preventDefault();
  if (pending) return;
  const current = (request = new AbortController());
  pending = true;
  error = "";
  try {
    await onSubmit(current.signal);
    if (!current.signal.aborted) {
      if (onSuccess) onSuccess();
    }
  } catch (cause) {
    if (!current.signal.aborted)
      error = cause instanceof Error ? cause.message : "Could not sign out.";
  } finally {
    if (!current.signal.aborted) pending = false;
  }
}
</script>
{#if !inline}<p>Sign out of {accountLabel} on this browser.</p>{/if}
<div class:logout-inline={inline}>
  <AuthForm
    {action}
    onsubmit={submit}
    {pending}
    {error}
    submitLabel={inline ? "Log out" : "Sign out"}
    busyLabel={inline ? "Logging out…" : "Signing out…"}
  ></AuthForm>
</div>
<style>
  .logout-inline :global(fieldset) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .logout-inline :global(.form-actions) {
    margin-top: 0;
  }
  .logout-inline :global(.form-actions .save) {
    background: var(--surface);
    border-color: var(--line);
    color: var(--ink);
    font-size: var(--font-size-ui);
    text-wrap: nowrap;
  }
  .logout-inline :global(.auth-feedback) {
    margin: 0;
  }
  .logout-inline :global(.form-actions .save:hover:not(:disabled)) {
    background: var(--table-hover);
    border-color: var(--line-strong);
  }
  p {
    color: var(--muted);
    font-size: 11px;
    line-height: 1.6;
    margin: 0 0 14px;
  }
</style>
