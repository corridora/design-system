<script lang="ts">
  import { tick } from 'svelte';
  import FormField from "./FormField.svelte";
  import ExpandableOverlay from './ExpandableOverlay.svelte';
  import { avatarError, AVATAR_TYPES } from "../forms.js";
  let {
    id,
    name,
    label = "Upload photo",
    file = $bindable<File | null>(null),
    imageUrl = "",
    initials = "",
    disabled = false,
    maxBytes = 256 * 1024,
    onRemove,
    confirmRemoval = false,
  }: {
    id?: string;
    name?: string;
    label?: string;
    file?: File | null;
    imageUrl?: string;
    initials?: string;
    disabled?: boolean;
    maxBytes?: number;
    onRemove?: () => void;
    /** Confirm removing the current picture before changing the form draft. */
    confirmRemoval?: boolean;
  } = $props();
  const uid = $props.id();
  const inputId = $derived(id ?? uid);
  let input = $state<HTMLInputElement>();
  let removeButton = $state<HTMLButtonElement>();
  let removalOpen = $state(false);
  let preview = $state("");
  let error = $state("");
  $effect(() => {
    if (!file) {
      preview = "";
      if (input) input.value = "";
      return;
    }
    const url = URL.createObjectURL(file);
    preview = url;
    return () => URL.revokeObjectURL(url);
  });
  $effect(() => input?.setCustomValidity(error));
  $effect(() => {
    const form = input?.form;
    if (!form) return;
    const reset = () => {
      file = null;
      error = "";
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  });
  function choose(event: Event) {
    const next = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
    error = next ? avatarError(next, maxBytes) : "";
    file = error ? null : next;
  }
  function remove() {
    file = null;
    error = "";
    onRemove?.();
  }
  async function confirmRemove() {
    if (disabled) return;
    remove();
    removalOpen = false;
    await tick();
    input?.focus();
  }
</script>

<FormField
  id={inputId}
  {label}
  {error}
  hint={`PNG, JPEG, WebP, or GIF · up to ${Math.round(maxBytes / 1024)} KiB`}
>
  <div class="file-control">
    <div class="file-avatar" aria-label="Profile photo">
      {#if preview || imageUrl}<img
          src={preview || imageUrl}
          alt="Profile portrait"
        />{:else}<span>{initials || "—"}</span>{/if}
    </div>
    <div>
      <input
        id={inputId}
        {name}
        type="file"
        accept={AVATAR_TYPES.join(",")}
        {disabled}
        bind:this={input}
        onchange={choose}
        aria-invalid={!!error || undefined}
        aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ""}`}
      />
      {#if file || imageUrl}<button type="button" {disabled} bind:this={removeButton} onclick={() => { if (confirmRemoval) removalOpen = true; else remove(); }}
          >Remove photo</button
        >{/if}
    </div>
  </div>
</FormField>
{#if confirmRemoval && removalOpen}
  <ExpandableOverlay modal label="Remove profile picture" title="Remove profile picture" bind:open={removalOpen} triggerElement={removeButton}>
    {#snippet trigger()}{/snippet}
    <p>Remove this picture? The change will be applied when you save the form.</p>
    {#snippet actions()}
      <button type="button" class="btn-secondary" data-tone="danger" {disabled} onclick={confirmRemove}>Remove picture</button>
      <button type="button" class="btn-secondary" onclick={() => removalOpen = false}>Cancel</button>
    {/snippet}
  </ExpandableOverlay>
{/if}

<style>
  .file-control {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }
  .file-control > div:last-child {
    min-width: 0;
    flex: 1;
  }
  .file-avatar {
    width: 64px;
    height: 64px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    overflow: hidden;
    background: var(--table-detail-bg);
    color: var(--purple);
    font-size: 18px;
  }
  .file-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  input {
    width: 100%;
    padding: 5px 0;
    font: inherit;
    font-size: 11px;
  }
  input::file-selector-button {
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--surface);
    color: var(--ink);
    padding: 5px 7px;
    font: inherit;
    font-size: 11px;
  }
  button {
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--surface);
    color: var(--ink);
    padding: 5px 7px;
    font: inherit;
    font-size: 11px;
    margin-top: 6px;
  }
</style>
