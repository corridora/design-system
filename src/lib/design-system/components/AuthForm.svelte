<script lang="ts">
import type { Snippet } from "svelte";
import AuthFeedback from "./AuthFeedback.svelte";
import FormActions from "./FormActions.svelte";
import { useAuthFormHost } from '../auth-form-context';
let {
  action,
  onsubmit,
  pending = false,
  disabled = false,
  error = "",
  submitLabel,
  busyLabel = "Working…",
  children,
}: {
  action: string;
  onsubmit: (event: SubmitEvent) => void | Promise<void>;
  pending?: boolean;
  disabled?: boolean;
  error?: string;
  submitLabel: string;
  busyLabel?: string;
  children?: Snippet;
} = $props();
const host = useAuthFormHost();
const busy = $derived(host?.pending ?? pending);
function hostEnhancement(form: HTMLFormElement) { return host?.enhance(form); }
</script>
<form method="POST" action={host?.action ?? action} onsubmit={host ? undefined : onsubmit} use:hostEnhancement aria-busy={busy}>
  {#if host}{#each Object.entries(host.fields) as [name, value]}<input type="hidden" {name} {value}/>{/each}{/if}
  <fieldset disabled={busy || disabled}>
    {#if children}
      {@render children()}
    {/if}
    <AuthFeedback message={host?.error ?? error} tone="error" />
    <FormActions {busy} {disabled} {submitLabel} {busyLabel} reset={false} />
  </fieldset>
</form>
<style>
  fieldset {
    display: grid;
    gap: 14px;
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }
</style>
