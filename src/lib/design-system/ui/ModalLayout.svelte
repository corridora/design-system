<script lang="ts">
  import type { Snippet } from "svelte";
  import ButtonGroup from "../components/ButtonGroup.svelte";
  let { header, navigation, children, actions }: { header: Snippet; navigation?: Snippet; children: Snippet; actions: Snippet } = $props();
</script>

<header class="modal-header">{@render header()}</header>
{#if navigation}<div class="modal-navigation">{@render navigation()}</div>{/if}
<div class="modal-body">{@render children()}</div>
<footer class="modal-actions form-actions"><ButtonGroup label="Modal actions">{@render actions()}</ButtonGroup></footer>

<style>
  .modal-header,
  .modal-navigation,
  .modal-body,
  .modal-actions {
    min-width: 0;
  }
  .modal-header,
  .modal-navigation,
  .modal-actions {
    flex: 0 0 auto;
  }
  .modal-header {
    gap: var(--space-2, 8px);
  }
  .modal-navigation {
    padding: var(--panel-padding, 24px) var(--panel-padding, 24px) 0;
  }
  .modal-header :global(:is(h1, h2, h3)) {
    overflow-wrap: anywhere;
  }
  .modal-header > :global(button) {
    flex-shrink: 0;
  }
  .modal-body {
    padding: var(--panel-padding, 24px);
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }
  .modal-body > :global(:first-child) {
    margin-top: 0;
  }
  .modal-body > :global(:last-child) {
    margin-bottom: 0;
  }
  .modal-actions.form-actions {
    margin: 0;
    border-top-width: 1px;
    border-top-style: solid;
  }
</style>
