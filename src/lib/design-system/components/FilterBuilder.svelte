<script lang="ts">
import { tick, untrack } from "svelte";
import {
  setFilterCondition,
  booleanFilterError,
  copyFilterState,
  createFilterState,
  displayFilterValue,
  formatTrimRange,
  groupFilterConditions,
  trimRangeError,
  validateFilterState,
  type FilterCondition,
  type FilterSchema,
  type FilterState,
  type FilterProperty,
} from "../filter-state";
import Panel from "./Panel.svelte";
import Icon from "./Icon.svelte";
import TokenFilterInput from "./filtering/TokenFilterInput.svelte";
import AdvancedFilterRows from "./filtering/AdvancedFilterRows.svelte";
import type { ActiveFilter } from "./FilterList.svelte";
import ButtonGroup from "./ButtonGroup.svelte";

let {
  schema,
  value = $bindable<FilterState>(),
  appliedValue,
  label = "Filters",
  expanded = $bindable(false),
  disabled = false,
  onapply,
  onchange,
  validate,
}: {
  schema: FilterSchema;
  value?: FilterState;
  /** The query state currently shown in host results, separate from the panel draft. */
  appliedValue?: FilterState;
  label?: string;
  /** Whether the advanced filter overlay is open. */
  expanded?: boolean;
  disabled?: boolean;
  /** Resolve false when applying fails; the draft will remain unapplied. */
  onapply?: (value: FilterState) => void | boolean | Promise<void | boolean>;
  onchange?: (value: FilterState) => void;
  /** Host query constraints in addition to the shared editor validation. */
  validate?: (value: FilterState) => string[];
} = $props();
const effectiveSchema = $derived({ ...schema, requireTime: false });
const hasAdvancedFilters = $derived(schema.metrics.length > 0);
const quickProperties = $derived(schema.properties.filter(property => property.type === "boolean" && property.quickToggle));
let draft = $state(createFilterState());
const current = $derived(value ?? draft);
let applying = $state(false), applyAttention = $state(false), applyError = $state("");
let builderContent = $state<HTMLDivElement>();
let advancedButton = $state<HTMLButtonElement>();
let advancedEditor = $state<HTMLDivElement>();
const id = $props.id();
const attentionId = `${id}-apply-attention`;
const blocked = $derived(disabled || applying);
const currentSnapshot = $derived(JSON.stringify(copyFilterState(current)));
let appliedSnapshot = $state(untrack(() => currentSnapshot));
const resultSnapshot = $derived(appliedValue
  ? JSON.stringify(copyFilterState(appliedValue))
  : appliedSnapshot);
const result = $derived(JSON.parse(resultSnapshot) as FilterState);
const applied = $derived(resultSnapshot === currentSnapshot);
const groups = $derived(groupFilterConditions(result.conditions));

$effect(() => {
  if (!expanded || !builderContent || !advancedButton || !advancedEditor) return;
  const container = builderContent;
  const trigger = advancedButton;
  const panel = advancedEditor;
  const viewport = window.visualViewport;
  const rtl = getComputedStyle(trigger).direction === "rtl";
  const gutter = 8, gap = 6;

  function position() {
    const bounds = trigger.getBoundingClientRect();
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const viewWidth = viewport?.width ?? window.innerWidth;
    const viewHeight = viewport?.height ?? window.innerHeight;
    const width = Math.max(0, Math.min(450, container.clientWidth, viewWidth - gutter * 2));
    panel.style.width = `${width}px`;
    const alignedLeft = rtl ? bounds.left : bounds.right - width;
    panel.style.left = `${Math.max(left + gutter, Math.min(alignedLeft, left + viewWidth - width - gutter))}px`;

    const below = Math.max(0, top + viewHeight - bounds.bottom - gap - gutter);
    const above = Math.max(0, bounds.top - top - gap - gutter);
    const contentHeight = panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
    const opensAbove = below < contentHeight && above > below;
    const maxHeight = Math.min(640, Math.max(0, viewHeight - gutter * 2), opensAbove ? above : below);
    const height = Math.min(contentHeight, maxHeight);
    const anchoredTop = opensAbove ? bounds.top - gap - height : bounds.bottom + gap;
    panel.style.maxHeight = `${maxHeight}px`;
    panel.style.top = `${Math.max(top + gutter, Math.min(anchoredTop, top + viewHeight - gutter - height))}px`;
  }

  panel.showPopover?.();
  position();
  panel.focus({ preventScroll: true });

  const observer = new ResizeObserver(position);
  observer.observe(container);
  observer.observe(trigger);
  observer.observe(panel);
  window.addEventListener("resize", position);
  window.addEventListener("scroll", position, true);
  viewport?.addEventListener("resize", position);
  viewport?.addEventListener("scroll", position);
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", position);
    window.removeEventListener("scroll", position, true);
    viewport?.removeEventListener("resize", position);
    viewport?.removeEventListener("scroll", position);
    if (panel.hidePopover && panel.matches(":popover-open")) panel.hidePopover();
  };
});

function validationErrors(state: FilterState): string[] {
  return [...validateFilterState(state, effectiveSchema), ...(validate?.(state) ?? [])];
}
const errors = $derived(validationErrors(current));
const pills = $derived<ActiveFilter[]>([
  ...groups.map(group => ({
    key: group.id,
    label: schema.properties.find(property => property.key === group.key)?.label ?? group.key,
    value: group.values.map(displayFilterValue).join(" OR "),
    values: group.values.map(displayFilterValue),
    operator: group.operator,
    error: booleanFilterError(
      schema.properties.find(property => property.key === group.key),
      result.conditions,
    ),
  })),
  ...result.trims.map(trim => ({
    key: `trim:${trim.metric}`,
    label: `Trim ${schema.metrics.find(metric => metric.key === trim.metric)?.label ?? trim.metric}`,
    value: formatTrimRange(trim),
    error: !schema.metrics.some(metric => metric.key === trim.metric)
      ? "Choose a known trim metric."
      : trimRangeError(trim),
  })),
]);
function change(next: FilterState) {
  applyError = "";
  draft = next;
  value = next;
  onchange?.(copyFilterState(next));
}
function edit(next: FilterState) {
  if (!blocked) change(next);
}
async function submit(state: FilterState): Promise<boolean> {
  if (blocked) return false;
  const submitted = copyFilterState(state);
  const issues = validationErrors(submitted);
  if (issues.length) {
    applyError = issues.join(" ");
    return false;
  }
  applying = true;
  applyError = "";
  try {
    if (await onapply?.(submitted) === false) {
      applyAttention = true;
      return false;
    }
    appliedSnapshot = JSON.stringify(submitted);
    applyAttention = false;
    return true;
  } catch (cause) {
    applyError = cause instanceof Error ? cause.message : "Filters could not be applied. Try again.";
    applyAttention = true;
    return false;
  } finally {
    applying = false;
  }
}
async function apply() {
  if (await submit(current)) await closeAdvanced();
}
async function updateApplied(update: (state: FilterState) => FilterState): Promise<boolean> {
  // Search and pill actions apply against results while preserving unfinished panel edits.
  const nextDraft = update(copyFilterState(current));
  if (!await submit(update(copyFilterState(result)))) return false;
  change(nextDraft);
  return true;
}
function addText(condition: FilterCondition, replaceText = false): Promise<boolean> {
  const property = replaceText ? { key: condition.key, multiple: false }
    : schema.properties.find(property => property.key === condition.key)
    ?? (schema.textSearch?.key === condition.key ? { key: condition.key, multiple: false } : undefined);
  return updateApplied(state => ({
    ...state,
    conditions: setFilterCondition(state.conditions, condition, property),
  }));
}
function toggleQuick(property: FilterProperty) {
  const active = result.conditions.some(condition => condition.key === property.key &&
    (condition.operator === "eq" ? condition.value === true : condition.value === false));
  return updateApplied(state => ({ ...state, conditions: active
    ? state.conditions.filter(condition => condition.key !== property.key)
    : setFilterCondition(state.conditions, { key: property.key, operator: "eq", value: true }, property),
  }));
}
function withoutFilter(state: FilterState, key: string): FilterState {
  const group = groups.find(group => group.id === key);
  return group
    ? {
        ...state,
        conditions: state.conditions.filter(condition => !(
          condition.key === group.key && condition.operator === group.operator && group.values.includes(condition.value)
        )),
      }
    : { ...state, trims: state.trims.filter(trim => `trim:${trim.metric}` !== key) };
}
async function discard() {
  if (blocked) return;
  change(copyFilterState(result));
  applyAttention = false;
  await closeAdvanced();
}
async function closeAdvanced() {
  expanded = false;
  await tick();
  advancedButton?.focus({ preventScroll: true });
}
function outside(event: PointerEvent) {
  if (!expanded || blocked || !advancedEditor || !advancedButton) return;
  const path = event.composedPath();
  if (!path.includes(advancedEditor) && !path.includes(advancedButton)) expanded = false;
}
function onkeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !expanded || blocked) return;
  const path = event.composedPath();
  if ((!advancedEditor || !path.includes(advancedEditor)) && (!advancedButton || !path.includes(advancedButton))) return;
  event.preventDefault();
  void closeAdvanced();
}
</script>

<svelte:document onpointerdown={outside} {onkeydown}/>

<div class="filter-builder">
  <Panel ariaLabel={label}>
    <div class="builder-content" bind:this={builderContent}>
      <div class="builder-toolbar">
        <TokenFilterInput {schema} filters={pills} {label} disabled={blocked}
          onadd={addText} onremove={key => updateApplied(state => withoutFilter(state, key))}
          onclear={() => updateApplied(state => ({ ...state, conditions: [], trims: [] }))}/>
        {#if hasAdvancedFilters}
          <div class="builder-advanced">
            <ButtonGroup label={`${label} visibility`} align="start">
              <button type="button" bind:this={advancedButton} disabled={blocked}
                aria-expanded={expanded}
                aria-controls={`${id}-controls`} aria-label={`Advanced ${label}`}
                onclick={() => expanded = !expanded}>
                Advanced <Icon name={expanded ? "down" : "chevron"} size={14}/>
              </button>
            </ButtonGroup>
            <div id={`${id}-controls`} class="builder-editor" popover="manual" role="region" tabindex="-1"
              aria-label={`Advanced ${label}`} hidden={!expanded} bind:this={advancedEditor}>
              {#if expanded}
                <AdvancedFilterRows metrics={schema.metrics} trims={current.trims} disabled={blocked}
                  onchange={trims => edit({ ...current, trims })}/>
                <ButtonGroup label="Filter actions" align="start" compact wrap>
                  <button type="button" data-tone="primary" class:apply-attention={applyAttention && !applied}
                    aria-describedby={applyAttention && !applied ? attentionId : undefined}
                    disabled={blocked || applied || !!errors.length} onclick={apply}>Apply</button>
                  <button type="button" disabled={blocked} onclick={discard}>Discard</button>
                </ButtonGroup>
                {#if applyAttention && !applied}
                  <span id={attentionId} role="status">You have unapplied changes. Select Apply to update the results or Discard to reset them.</span>
                {/if}
                {#if applyError}
                  <span class="invalid" role="alert">{applyError}</span>
                {:else if errors.length}
                  <ul class="validation-errors" role="alert">
                    {#each errors as error}<li>{error}</li>{/each}
                  </ul>
                {/if}
              {/if}
            </div>
          </div>
        {/if}
      </div>
      {#if quickProperties.length}
        <div class="builder-quick" role="group" aria-label={`${label} quick filters`}>
          {#each quickProperties as property (property.key)}
            {@const active = result.conditions.some(condition => condition.key === property.key &&
              (condition.operator === 'eq' ? condition.value === true : condition.value === false))}
            <button type="button" class="btn-secondary btn-sm quick-filter" class:active aria-pressed={active} disabled={blocked}
              onclick={() => { void toggleQuick(property); }}>{property.label ?? property.key}</button>
          {/each}
        </div>
      {/if}
      {#if applyError && (!expanded || !hasAdvancedFilters)}<span class="invalid" role="alert">{applyError}</span>{/if}
    </div>
  </Panel>
</div>

<style>
.filter-builder, .builder-content, .builder-editor { min-width: 0; }
.builder-content { display: grid; gap: var(--space-2); }
.builder-toolbar { display: flex; flex-wrap: wrap; align-items: start; gap: var(--space-2); min-width: 0; }
.builder-toolbar > :global(.token-filter-input) { flex: 1 1 280px; }
.builder-advanced { flex: 0 0 auto; margin-inline-start: auto; }
.builder-quick { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.quick-filter { min-height: var(--control-height-sm); border-radius: var(--radius-full); }
.quick-filter.active { border-color: var(--accent); background: var(--filter-pill-bg); color: var(--accent); }
.filter-builder :global(.panel) { margin-bottom: 0; }
.builder-editor:not([hidden]) {
  display: grid;
  position: fixed;
  inset: auto;
  box-sizing: border-box;
  margin: 0;
  gap: var(--space-2);
  padding: var(--space-3);
  overflow: auto;
  overscroll-behavior: contain;
  border: var(--control-border-width) solid var(--control-border);
  border-radius: var(--panel-radius);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-lg);
}
span { color: var(--muted); font-size: var(--font-size-ui); }
.invalid, .validation-errors { color: var(--danger); }
.validation-errors { margin: 0; padding-left: var(--space-5); font-size: var(--font-size-ui); }
.apply-attention { outline: var(--control-focus-outline); outline-offset: 2px; }
</style>
