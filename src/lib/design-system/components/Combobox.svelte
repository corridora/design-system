<script lang="ts">
import { onDestroy, untrack } from "svelte";
import { matchesComboboxOption, type ComboboxOption } from "../combobox.js";
import { nextComboboxIndex } from "../observe-list-navigation.js";
import Icon from './Icon.svelte';
import Tooltip from './Tooltip.svelte';
let {
  id,
  label,
  showLabel = true,
  value = $bindable(""),
  currentLabel,
  options,
  placeholder = "",
  name,
  required = false,
  maxlength,
  disabled = false,
  describedBy,
  invalid = false,
  clearable = false,
  allowCustom = false,
  limit = 50,
  match = matchesComboboxOption,
  exactMatch = (option, query) =>
    option.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase(),
  onchange,
  compact = false,
  variant = "default",
  title,
  menuWidth = 350,
  openOnFocus = true,
  onsearch,
  commitOnBlur = false,
  blurDelay = 120,
  highlightFirst = false,
  query = $bindable(""),
  open = $bindable(false),
  busy = false,
  element = $bindable(),
  listLabel,
  emptyLabel = "No matching values",
  inputClass = "",
  onkeydown,
}: {
  id?: string;
  label?: string;
  showLabel?: boolean;
  value?: string;
  currentLabel?: string;
  options: ComboboxOption[];
  placeholder?: string;
  name?: string;
  required?: boolean;
  maxlength?: number;
  disabled?: boolean;
  describedBy?: string;
  invalid?: boolean;
  clearable?: boolean;
  allowCustom?: boolean;
  limit?: number;
  match?: (option: ComboboxOption, query: string) => boolean;
  exactMatch?: (option: ComboboxOption, query: string) => boolean;
  onchange?: (value: string) => void;
  compact?: boolean;
  variant?: "default" | "inline" | "tokens";
  title?: string;
  /** Optional width cap; menus never exceed 350px or the viewport. */
  menuWidth?: number;
  openOnFocus?: boolean;
  onsearch?: (query: string) => void;
  commitOnBlur?: boolean;
  blurDelay?: number;
  highlightFirst?: boolean;
  query?: string;
  open?: boolean;
  busy?: boolean;
  element?: HTMLInputElement;
  listLabel?: string;
  emptyLabel?: string;
  inputClass?: string;
  /** Runs before combobox navigation, for composite input keyboard behavior. */
  onkeydown?: (event: KeyboardEvent) => void;
} = $props();
const instanceId = $props.id();
const inputId = $derived(id ?? `${instanceId}-input`);
const listId = $derived(`${inputId}-list`);
const selectedLabel = $derived(
  currentLabel ?? options.find((option) => option.value === value)?.label ?? value,
);
const matches = $derived(options.filter(option => !query.trim() || query === selectedLabel || match(option, query)));
const visible = $derived(matches.slice(0, limit));
const navigable = $derived(visible.flatMap((option, index) => option.disabled ? [] : [index]));
let menu = $state<HTMLDivElement>();
let truncatedOptions = $state<string[]>([]);

$effect(() => {
  element?.setCustomValidity(required && !value ? 'Choose an option.' : '');
});

// The browser top layer keeps menus visible inside compact cards and drawers.
$effect(() => {
  if (!expanded || !menu || !element) return;
  visible;
  matches.length;
  const panel = menu, input = element;
  panel.showPopover?.();
  const position = () => {
    const bounds = input.getBoundingClientRect();
    const maxWidth = Math.max(0, Math.min(350, menuWidth, window.innerWidth - 16));
    panel.style.width = 'max-content';
    panel.style.maxWidth = `${maxWidth}px`;
    const width = panel.getBoundingClientRect().width;
    const below = window.innerHeight - bounds.bottom - 12;
    const above = bounds.top - 12;
    const downward = below >= Math.min(panel.scrollHeight, 160) || below >= above;
    const maxHeight = Math.max(40, Math.min(280, downward ? below : above));
    panel.style.maxHeight = `${maxHeight}px`;
    panel.style.left = `${Math.max(8, Math.min(bounds.left, window.innerWidth - width - 8))}px`;
    panel.style.top = `${downward ? bounds.bottom + 4 : Math.max(8, bounds.top - Math.min(panel.scrollHeight, maxHeight) - 4)}px`;
    const truncated = Array.from(panel.querySelectorAll<HTMLElement>('.combobox-option-label'))
      .filter(label => label.scrollWidth > label.clientWidth)
      .map(label => label.dataset.optionValue ?? '');
    const previous = untrack(() => truncatedOptions);
    if (truncated.length !== previous.length || truncated.some((value, index) => value !== previous[index])) truncatedOptions = truncated;
  };
  const outside = (event: PointerEvent) => {
    if (event.target instanceof Node && !panel.contains(event.target) && !input.parentElement?.contains(event.target)) close();
  };
  position();
  const observer = new ResizeObserver(position);
  observer.observe(input); observer.observe(panel);
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, true);
  document.addEventListener('pointerdown', outside);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', position);
    window.removeEventListener('scroll', position, true);
    document.removeEventListener('pointerdown', outside);
    if (panel.matches(':popover-open')) panel.hidePopover?.();
  };
});
let activeIndex = $state(-1);
let edited = false;
let blurTimer: number | undefined;
const expanded = $derived(open && !disabled);
$effect(() => {
  if (disabled) { open = false; activeIndex = -1; }
});
const activeId = $derived(
  expanded && activeIndex >= 0 && visible[activeIndex] ? `${inputId}-option-${activeIndex}` : undefined,
);
$effect(() => {
  const selected = selectedLabel;
  if (!untrack(() => open)) query = selected;
});
$effect(() => {
  if (activeIndex >= visible.length) activeIndex = -1;
});
function cancelBlur() {
  if (blurTimer !== undefined) window.clearTimeout(blurTimer);
  blurTimer = undefined;
}
onDestroy(cancelBlur);
function close() {
  cancelBlur();
  open = false;
  activeIndex = -1;
  edited = false;
  query = selectedLabel;
}
function commit(next: string) {
  close();
  if (options.some(option => option.value === next && option.disabled)) return;
  value = next;
  onchange?.(next);
}
function clear(event: MouseEvent) {
  event.stopPropagation();
  cancelBlur();
  element?.focus();
  value = '';
  query = '';
  edited = false;
  activeIndex = -1;
  open = false;
  onchange?.('');
  onsearch?.('');
}
function blur() {
  cancelBlur();
  const finish = () => {
    if (commitOnBlur && edited) {
      const exact = options.find(
        (option) => (!query.trim() && option.value === "") || exactMatch(option, query),
      );
      if (exact) {
        commit(exact.value);
        return;
      }
      if (allowCustom) {
        commit(query.trim());
        return;
      }
    }
    close();
  };
  if (blurDelay === 0) finish();
  else blurTimer = window.setTimeout(finish, blurDelay);
}
function keydown(event: KeyboardEvent) {
  if (event.isComposing) return;
  onkeydown?.(event);
  if (event.defaultPrevented) return;
  if (event.key === "Escape" && open) {
    event.preventDefault();
    event.stopPropagation();
    close();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    cancelBlur();
    activeIndex = navigable[nextComboboxIndex(
      navigable.indexOf(activeIndex),
      navigable.length,
      event.key === "ArrowDown" ? 1 : -1,
      open,
    )] ?? -1;
    open = true;
    queueMicrotask(() => {
      if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
    });
  } else if ((event.key === "Home" || event.key === "End") && open && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    activeIndex = (event.key === "Home" ? navigable[0] : navigable.at(-1)) ?? -1;
    queueMicrotask(() => {
      if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
    });
  } else if (event.key === "Enter" && open) {
    event.preventDefault();
    const option =
      visible[activeIndex] ??
      options.find((option) => exactMatch(option, query)) ??
      (!allowCustom ? visible.find(option => !option.disabled) : undefined);
    if (option) commit(option.value);
    else if (allowCustom && query.trim()) commit(query.trim());
  }
}
</script>

<div class="combobox" class:field={!!label && showLabel} class:is-expanded={expanded} class:has-options={options.length > 0} class:has-clear={clearable && !!value && !disabled} class:compact class:inline={variant === "inline"} class:tokens={variant === "tokens"}>
  {#if label && showLabel}
    <label for={inputId}>{label}</label>
  {/if}
  {#if name}<input type="hidden" {name} {value} {disabled}/>{/if}
  <div class="combobox-control">
  <input
    id={inputId}
    bind:this={element}
    value={open ? query : selectedLabel}
    type="search"
    class={inputClass}
    role="combobox"
    aria-label={!showLabel ? label : undefined}
    aria-expanded={expanded}
    aria-controls={listId}
    aria-activedescendant={activeId}
    aria-autocomplete="list"
    aria-busy={busy || undefined}
    aria-describedby={describedBy}
    aria-invalid={invalid || undefined}
    {placeholder}
    {required}
    {maxlength}
    {disabled}
    title={title ?? selectedLabel}
    onclick={() => { if (!open) { query = selectedLabel; open = true; } if (!edited) element?.select(); }}
    autocomplete="off"
    onfocus={() => {
      cancelBlur();
      query = selectedLabel;
      open = openOnFocus;
      edited = false;
      activeIndex = highlightFirst ? navigable[0] ?? -1 : -1;
      element?.select();
    }}
    oninput={(event) => {
      query = event.currentTarget.value;
      edited = true;
      open = true;
      activeIndex = highlightFirst ? visible.findIndex((option) => !option.pinned && !option.disabled) : -1;
      onsearch?.(query);
    }}
    onkeydown={keydown}
    onblur={blur}
  >
  {#if clearable && value && !disabled}<button type="button" class="combobox-clear" aria-label={`Clear ${label ?? 'selection'}`} title={`Clear ${label ?? 'selection'}`}
    onmousedown={event => event.preventDefault()} onclick={clear}>×</button>{/if}
  {#if options.length > 0}
    <span class="combobox-indicator" aria-hidden="true"><Icon name="down" size={14}/></span>
  {/if}
  </div>
  {#if expanded}
    <div
      popover="manual"
      bind:this={menu}
      id={listId}
      class="combobox-menu"
      role="listbox"
      aria-label={listLabel ?? `${label ?? "Value"} suggestions`}
    >
      {#each visible as option, index (option.value)}
        {#if option.group && (index === 0 || visible[index - 1].group !== option.group)}<div class="combobox-group">{option.group}</div>{/if}
        {@const truncated = truncatedOptions.includes(option.value)}
        <Tooltip content={option.label} disabled={!truncated} open={truncated && index === activeIndex} placement="top">
        {#snippet trigger(attributes)}
        <button
          id={`${inputId}-option-${index}`}
          type="button"
          role="option"
          tabindex="-1"
          aria-selected={option.value === value}
          disabled={option.disabled}
          aria-disabled={option.disabled || undefined}
          aria-describedby={truncated ? attributes['aria-describedby'] : undefined}
          class:is-highlighted={index === activeIndex}
          class:is-selected={option.value === value}
          onmousedown={(event) => event.preventDefault()}
          onpointerenter={attributes.onpointerenter}
          onpointerleave={attributes.onpointerleave}
          onfocus={attributes.onfocus}
          onblur={attributes.onblur}
          onkeydown={attributes.onkeydown}
          onmouseenter={() => (activeIndex = index)}
          onclick={() => commit(option.value)}
        >
          <span class="combobox-option-label" data-option-value={option.value}>{option.label}</span>
        </button>
        {/snippet}
        </Tooltip>
      {:else}
        <div class="combobox-empty" role="status">
          {allowCustom && query.trim() ? "Press Enter to use this value" : emptyLabel}
        </div>
      {/each}
      {#if matches.length > visible.length}<div class="combobox-empty" role="status">Showing {visible.length} of {matches.length}. Type to narrow the choices.</div>{/if}
    </div>
  {/if}
</div>

<style>
  .combobox {
    position: relative;
    min-width: 0;
    width: 100%;
    color: var(--combobox-ink, var(--ink));
    font-size: var(--font-size-control);
  }
  .combobox:has(input:focus) {
    z-index: 45;
  }
  .combobox.field {
    display: grid;
    gap: var(--field-gap);
  }
  .combobox > label {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-label);
  }
  .combobox-control {
    position: relative;
    min-width: 0;
  }
  .combobox-control > input[role="combobox"] {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--control-height);
    border: var(--control-border-width) solid var(--combobox-border, var(--control-border));
    border-radius: var(--control-radius);
    padding: 0 var(--input-padding-inline);
    background: var(--combobox-background, var(--surface));
    box-shadow: var(--shadow-xs);
    color: inherit;
    font: inherit;
    line-height: var(--line-height-control);
    text-overflow: ellipsis;
    transition: border-color var(--duration-fast) var(--ease), box-shadow var(--duration-fast) var(--ease);
  }
  .combobox-control > input[role="combobox"]:hover:not(:disabled):not(:focus) {
    border-color: var(--control-border-hover);
  }
  .combobox-control > input[role="combobox"]::-webkit-search-cancel-button {
    display: none;
  }
  .combobox-control > input[role="combobox"]:disabled {
    background: var(--surface-sunken);
    box-shadow: none;
    opacity: var(--input-disabled-opacity);
    cursor: not-allowed;
  }
  .combobox-control > input[role="combobox"]:focus-visible {
    outline: none;
    border-color: var(--combobox-focus, var(--control-focus-ring-color));
    box-shadow: var(--control-focus-ring);
  }
  .combobox-control > input[role="combobox"][aria-invalid="true"] {
    border-color: var(--danger);
  }
  .combobox-control > input[role="combobox"][aria-invalid="true"]:focus-visible {
    box-shadow: var(--control-danger-ring);
  }
  .combobox.compact input[role="combobox"] {
    height: var(--control-height-sm);
    min-height: var(--control-height-sm);
    max-height: var(--control-height-sm);
    padding: 0 var(--input-padding-inline-sm);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .combobox.has-clear input[role="combobox"] {
    padding-right: 32px;
  }
  .combobox.has-options input[role="combobox"] {
    padding-right: 30px;
  }
  .combobox.has-options.has-clear input[role="combobox"] {
    padding-right: 54px;
  }
  .combobox-indicator {
    position: absolute;
    top: 50%;
    right: 9px;
    display: flex;
    transform: translateY(-50%);
    color: var(--combobox-muted, var(--muted));
    pointer-events: none;
  }
  .combobox.is-expanded .combobox-indicator {
    transform: translateY(-50%) rotate(180deg);
  }
  .combobox-control > input:disabled ~ .combobox-indicator {
    opacity: var(--control-disabled-opacity);
  }
  .combobox-clear {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    right: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    color: var(--combobox-muted, var(--muted));
    font: inherit;
    font-size: var(--font-size-lead);
    line-height: 1;
  }
  .combobox-clear:hover {
    background: var(--combobox-hover, var(--button-hover-bg));
    color: inherit;
  }
  .combobox-clear:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: 1px;
  }
  .combobox.has-options .combobox-clear {
    right: 26px;
  }
  .combobox.inline {
    color: inherit;
    width: 74px;
  }
  .combobox.inline input[role="combobox"] {
    height: auto;
    border: 0;
    border-radius: var(--radius-sm);
    box-shadow: none;
    padding: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-decoration: inherit;
    line-height: inherit;
  }
  .combobox.inline.has-clear input[role="combobox"] {
    padding-right: 24px;
  }
  .combobox.inline .combobox-clear {
    right: 0;
  }
  .combobox.inline.has-options input[role="combobox"] {
    padding-right: 18px;
  }
  .combobox.inline.has-options.has-clear input[role="combobox"] {
    padding-right: 42px;
  }
  .combobox.inline .combobox-indicator {
    right: 0;
  }
  .combobox.inline.has-options .combobox-clear {
    right: 18px;
  }
  .combobox.tokens input[role="combobox"] {
    height: calc(var(--control-height) - 2 * var(--control-border-width));
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    padding-inline-start: 0;
  }
  .combobox.tokens input[role="combobox"]:focus-visible {
    box-shadow: none;
  }
  .combobox-menu {
    position: fixed;
    inset: auto;
    margin: 0;
    z-index: 1000;
    box-sizing: border-box;
    width: max-content;
    max-width: min(350px, calc(100vw - 16px));
    min-width: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-1);
    border: 1px solid var(--combobox-border, var(--line));
    border-radius: var(--radius-lg);
    background: var(--combobox-menu-background, var(--surface));
    color: var(--combobox-ink, var(--ink));
    box-shadow: var(--shadow-lg);
    font-family: inherit;
  }
  .combobox-menu:not(:popover-open) {
    display: none;
  }
  .combobox-menu :global(.cx-tooltip) {
    display: block;
    width: 100%;
    min-width: 0;
    max-width: 100%;
  }
  .combobox-menu button {
    display: block;
    width: 100%;
    height: auto;
    min-height: var(--control-height-sm);
    margin: 0;
    padding: var(--control-option-padding);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    color: inherit;
    font: inherit;
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-normal);
    line-height: var(--line-height-ui);
    text-align: left;
    white-space: nowrap;
  }
  .combobox-option-label {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .combobox-menu button.is-selected {
    font-weight: 600;
  }
  .combobox-menu button:disabled {
    opacity: var(--control-disabled-opacity);
    cursor: not-allowed;
  }
  .combobox-menu button:hover,
  .combobox-menu button.is-highlighted {
    background: var(--combobox-hover, var(--button-hover-bg));
  }
  .combobox-empty {
    padding: var(--control-option-padding);
    color: var(--combobox-muted, var(--ink-muted));
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
  }
  .combobox-group {
    padding: var(--control-option-padding);
    color: var(--combobox-muted, var(--ink-muted));
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
    font-weight: var(--font-weight-label);
    border-top: 1px solid var(--combobox-border, var(--line));
    margin-top: 3px;
  }
</style>
