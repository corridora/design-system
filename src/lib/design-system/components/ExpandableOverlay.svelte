<script lang="ts">
import type { Snippet } from "svelte";
import { dialogLifecycle, nonmodalPanelLifecycle } from "../dialog-lifecycle.js";
import ModalLayout from "../ui/ModalLayout.svelte";

interface Props {
  /** Button label when collapsed. */
  label: string;
  /** Panel heading; defaults to label. */
  title?: string;
  /** Controlled open state (bindable). Starts collapsed. */
  open?: boolean;
  /** Open the panel when this becomes true (e.g. form validation error). */
  forceOpen?: boolean;
  buttonClass?: string;
  /** Extra classes on the floating panel (e.g. expandable-overlay--wide). */
  panelClass?: string;
  /** Render the panel as a blocking, focus-trapped modal with a backdrop. */
  modal?: boolean;
  /** Optional control in place of the default toggle button. */
  trigger?: Snippet;
  /** Focus owner for a custom trigger, including select controls. */
  triggerElement?: HTMLElement;
  children: Snippet;
  actions?: Snippet;
}

let {
  label,
  title = label,
  open = $bindable(false),
  forceOpen = false,
  buttonClass = "btn-secondary btn-sm",
  panelClass = "",
  modal = false,
  trigger: triggerContent,
  triggerElement,
  children,
  actions: modalActions,
}: Props = $props();

const uid = $props.id();
let root = $state<HTMLDivElement | undefined>();
let trigger = $state<HTMLButtonElement | undefined>();
let panel = $state<HTMLDivElement | undefined>();

$effect(() => {
  if (forceOpen) open = true;
});

function toggle() {
  open = !open;
}

function close() {
  open = false;
}

$effect(() => {
  if (!open || !panel || !root) return;
  return modal
    ? dialogLifecycle(panel, { modal: true, onclose: close, trigger: triggerElement ?? trigger })
    : nonmodalPanelLifecycle(panel, { root, onclose: close, trigger: triggerElement ?? trigger });
});
</script>

<div class="expandable-overlay" class:is-expanded={open} bind:this={root}>
  {#if triggerContent}
    {@render triggerContent()}
  {:else}
    <button
      bind:this={trigger}
      type="button"
      class={buttonClass}
      class:is-expanded={open}
      aria-controls={`overlay-${uid}`}
      aria-expanded={open}
      aria-haspopup="dialog"
      onclick={toggle}
    >
      {label}
    </button>
  {/if}
  {#if open}
    {#if modal}
      <button
        type="button"
        class="expandable-overlay-backdrop"
        data-dialog-backdrop
        aria-label={`Close ${title}`}
        tabindex="-1"
        onclick={close}
      ></button>
    {/if}
    <div
      id={`overlay-${uid}`}
      bind:this={panel}
      class="expandable-overlay-panel panel-dialog {panelClass}"
      class:panel={!modal}
      class:is-expanded={open}
      class:expandable-overlay-panel--modal={modal}
      role="dialog"
      aria-labelledby={modal ? `overlay-${uid}-title` : undefined}
      aria-label={modal ? undefined : title}
      aria-modal={modal ? "true" : undefined}
      tabindex="-1"
    >
      {#if modal}
        <ModalLayout>
          {#snippet header()}<h2 id={`overlay-${uid}-title`}>{title}</h2><button type="button" class="btn-ghost btn-sm" aria-label={`Close ${title}`} onclick={close}>×</button>{/snippet}
          {@render children()}
          {#snippet actions()}{#if modalActions}{@render modalActions()}{:else}<button class="btn-secondary" type="button" onclick={close}>Cancel</button>{/if}{/snippet}
        </ModalLayout>
      {:else}
      <div class="expandable-overlay-head">
        <p class="section-title" style="margin:0">{title}</p>
        <button
          type="button"
          class="btn-ghost btn-sm expandable-overlay-close"
          onclick={close}
          aria-label="Close"
        >
          ×
        </button>
      </div>
      <div class="expandable-overlay-body">
        {@render children()}
      </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .expandable-overlay {
    color: var(--ink);
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: stretch;
    min-width: 0;
    z-index: 5;
  }

  .expandable-overlay:has(.expandable-overlay-panel) {
    z-index: 40;
  }
  .expandable-overlay:has(.expandable-overlay-panel--modal) {
    z-index: 110;
  }

  .expandable-overlay-backdrop {
    position: fixed;
    inset: 0;
    z-index: 110;
    width: 100vw;
    height: 100dvh;
    min-height: 100dvh;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: var(--dialog-scrim);
  }

  .expandable-overlay-panel {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    z-index: 41;
    width: min(24rem, calc(100vw - 2 * var(--space-4)));
    min-width: 0;
    max-height: min(70vh, 36rem);
    overflow: auto;
    margin: 0;
    padding: var(--panel-padding);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow-lg);
    white-space: normal;
  }

  .expandable-overlay-panel:global(.expandable-overlay--wide) {
    width: min(40rem, calc(100vw - 2 * var(--space-4)));
  }

  .expandable-overlay-panel:global(.expandable-overlay--left) {
    right: auto;
    left: 0;
  }

  .expandable-overlay-panel.expandable-overlay-panel--modal {
    position: fixed;
    z-index: 111;
    top: 50%;
    right: auto;
    left: 50%;
    display: flex;
    flex-direction: column;
    width: min(40rem, calc(100vw - 2 * var(--space-4)));
    max-height: calc(100dvh - 2 * var(--space-4));
    overflow: hidden;
    overscroll-behavior: contain;
    padding: 0;
    border-radius: var(--dialog-radius);
    transform: translate(-50%, -50%);
  }

  .expandable-overlay-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--line);
  }

  button.expandable-overlay-close {
    flex-shrink: 0;
    font-size: var(--font-size-title);
    line-height: 1;
  }

  .expandable-overlay-body > :global(:first-child) {
    margin-top: 0;
  }
</style>
