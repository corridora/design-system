<script lang="ts">
  import type { Snippet } from 'svelte';
  import ModalLayout from '../ui/ModalLayout.svelte';

  let { open = $bindable(false), title, children, navigation, actions: footerActions, onclose, size = 'default', showCloseAction = true, dismissible = true }: {
    open?: boolean;
    title: string;
    children: Snippet;
    /** Navigation outside the scrollable body in wide modals. */
    navigation?: Snippet;
    actions?: Snippet;
    onclose?: () => void;
    size?: 'default' | 'wide';
    showCloseAction?: boolean;
    dismissible?: boolean;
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

<dialog bind:this={dialog} class:wide={size === 'wide'} aria-labelledby={heading} onclose={closed} oncancel={event => {if(!dismissible)event.preventDefault();}}>
  {#if size === 'wide'}
    <ModalLayout {navigation}>
      {#snippet header()}<h2 id={heading}>{title}</h2>{/snippet}
      {@render children()}
      {#snippet actions()}
        {@render footerActions?.()}
        {#if showCloseAction}<button type="button" disabled={!dismissible} onclick={() => dialog?.close()}>Close</button>{/if}
      {/snippet}
    </ModalLayout>
  {:else}
  <header><h2 id={heading}>{title}</h2></header>
  {@render navigation?.()}
  {@render children()}
  <footer>
    {@render footerActions?.()}
    {#if showCloseAction}<button type="button" disabled={!dismissible} onclick={() => dialog?.close()}>Close</button>{/if}
  </footer>
  {/if}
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
  dialog.wide[open] {display:flex;flex-direction:column;width:min(72rem,calc(100vw - 2rem));height:min(52rem,calc(100dvh - 2rem));max-height:calc(100dvh - 2rem);padding:0;overflow:hidden;}
  footer { display: flex; justify-content: flex-end; gap: var(--space-2); margin-top: var(--space-4); }
</style>
