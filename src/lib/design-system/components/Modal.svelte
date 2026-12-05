<script lang="ts">
  import type { Snippet } from 'svelte';

  let { open = $bindable(false), title, children, actions, onclose }: {
    open?: boolean;
    title: string;
    children: Snippet;
    actions?: Snippet;
    onclose?: () => void;
  } = $props();

  const heading = $props.id();
  let dialog = $state<HTMLDialogElement>();
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  function closed() {
    open = false;
    onclose?.();
  }
</script>

<dialog bind:this={dialog} aria-labelledby={heading} onclose={closed}>
  <header><h2 id={heading}>{title}</h2></header>
  {@render children()}
  <footer>
    {@render actions?.()}
    <button type="button" onclick={() => dialog?.close()}>Close</button>
  </footer>
</dialog>

<style>
  dialog {
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    width: min(36rem, calc(100% - 2rem));
  }
  dialog::backdrop { background: rgb(0 0 0 / .55); }
  footer { display: flex; justify-content: flex-end; gap: var(--space-2); margin-top: var(--space-4); }
</style>
