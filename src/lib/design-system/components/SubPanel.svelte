<script lang="ts">
import type { Snippet } from "svelte";
import Panel from "./Panel.svelte";
import ButtonGroup from "./ButtonGroup.svelte";
import Icon from "./Icon.svelte";
let {
  title = "",
  subtitle = "",
  children,
  actions: panelActions,
  footer,
  collapsible = false,
  overlay = false,
  expanded = $bindable(true),
}: {
  title?: string;
  subtitle?: string;
  children: Snippet;
  actions?: Snippet;
  footer?: Snippet;
  collapsible?: boolean;
  /** Open over following content while keeping the collapsed layout height. */
  overlay?: boolean;
  expanded?: boolean;
} = $props();
const uid = $props.id();
let body = $state<HTMLDivElement>();
let anchor = $state<HTMLDivElement>();

$effect(() => {
  if (!overlay || !expanded || !body || !anchor) return;
  const panel = body;
  const header = anchor;
  panel.showPopover();
  const position = () => {
    const bounds = header.getBoundingClientRect();
    const gutter = 8;
    const width = Math.max(0, Math.min(bounds.width, window.innerWidth - gutter * 2));
    panel.style.width = `${width}px`;
    panel.style.left = `${Math.max(gutter, Math.min(bounds.left, window.innerWidth - width - gutter))}px`;
    const below = Math.max(0, window.innerHeight - bounds.bottom - gutter);
    const above = Math.max(0, bounds.top - gutter);
    const upwards = below < Math.min(panel.scrollHeight, 200) && above > below;
    const maxHeight = Math.min(window.innerHeight * 0.7, 640, upwards ? above : below);
    panel.style.maxHeight = `${maxHeight}px`;
    panel.style.top = `${Math.max(gutter, upwards ? bounds.top - Math.min(panel.scrollHeight, maxHeight) : bounds.bottom)}px`;
  };
  position();
  const observer = new ResizeObserver(position);
  observer.observe(header);
  observer.observe(panel);
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, true);
  window.visualViewport?.addEventListener('resize', position);
  window.visualViewport?.addEventListener('scroll', position);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', position);
    window.removeEventListener('scroll', position, true);
    window.visualViewport?.removeEventListener('resize', position);
    window.visualViewport?.removeEventListener('scroll', position);
    if (panel.matches(':popover-open')) panel.hidePopover();
  };
});
</script>

{#if collapsible}
  <div class="sub-panel-disclosure" class:sub-panel-disclosure--overlay={overlay} class:is-collapsed={!expanded} bind:this={anchor}>
    <Panel variant="nested" {title} {subtitle} {footer} actions={panelActions}>
      {#snippet leading()}
        <div class="disclosure-toggle">
          <ButtonGroup label={`${title || "Panel"} visibility`} align="start" compact>
            <button
              type="button"
              class="icon-only"
              aria-expanded={expanded}
              aria-controls={`${uid}-body`}
              aria-label={`${expanded ? "Collapse" : "Expand"} ${title || "panel"}`}
              onclick={() => (expanded = !expanded)}
            >
              <Icon name={expanded ? "down" : "chevron"} size={14} />
            </button>
          </ButtonGroup>
        </div>
      {/snippet}
      <div id={`${uid}-body`} class="sub-panel-body" popover={overlay ? 'manual' : undefined} hidden={!expanded} bind:this={body}>{@render children()}</div>
    </Panel>
  </div>
{:else}
  <Panel variant="nested" {title} {subtitle} {children} actions={panelActions} {footer} />
{/if}

<style>
.sub-panel-disclosure {
  min-width: 0;
}
.sub-panel-disclosure--overlay :global(.sub-panel > .sub-panel-content) {
  padding: 0;
}
.sub-panel-disclosure--overlay .sub-panel-body {
  position: fixed;
  inset: auto;
  box-sizing: border-box;
  margin: 0;
  padding: var(--space-3);
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--line);
  border-radius: 0 0 var(--radius) var(--radius);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow);
}
.sub-panel-disclosure.is-collapsed :global(.sub-panel > .sub-panel-content),
.sub-panel-disclosure.is-collapsed :global(.sub-panel > .panel-footer),
[hidden] {
  display: none;
}
.disclosure-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
}
</style>
