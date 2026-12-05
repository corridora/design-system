<script lang="ts">
import { tick } from 'svelte';
import {
  parseFilterInput, validateFilterCondition,
  type FilterCondition, type FilterSchema,
} from '../../filter-state';
import { truncateFilterValue } from '../../filter-values';
import type { ComboboxOption } from '../../combobox';
import type { ActiveFilter } from '../FilterList.svelte';
import Combobox from '../Combobox.svelte';
import Icon from '../Icon.svelte';

let {
  schema, filters = [], label = 'Filters', disabled = false,
  onadd, onremove, onclear,
}: {
  schema: FilterSchema;
  filters?: ActiveFilter[];
  label?: string;
  disabled?: boolean;
  onadd: (condition: FilterCondition, replaceText?: boolean) => Promise<boolean>;
  onremove: (key: string) => Promise<boolean>;
  onclear: () => Promise<boolean>;
} = $props();
const id = $props.id();
let draft = $state('');
let error = $state('');
let submitting = $state(false);
let open = $state(false);
let input = $state<HTMLInputElement>();
let control = $state<HTMLDivElement>();
const blocked = $derived(disabled || submitting);
const context = $derived.by(() => {
  const match = draft.trimStart().match(/^([^\s:!'"\\]+)(!:|:)(.*)$/u);
  return match ? {
    key: match[1], operator: match[2] === '!:' ? 'neq' as const : 'eq' as const,
    partial: match[3].replace(/^["']/, '').replace(/["']$/, ''),
    property: schema.properties.find(property => property.key === match[1]),
  } : undefined;
});
const options = $derived.by((): ComboboxOption[] => {
  if (context) {
    const property = context.property;
    if (!property || !(property.operators ?? ['eq', 'neq']).includes(context.operator)) return [];
    const values = property.type === 'boolean'
      ? [{ value: 'true', label: 'True' }, { value: 'false', label: 'False' }]
      : property.options ?? [];
    return values.filter(option =>
      `${option.label} ${option.value} ${option.searchText ?? ''}`.toLocaleLowerCase().includes(context.partial.toLocaleLowerCase()),
    ).map(option => ({
      ...option,
      value: `${property.key}${context.operator === 'neq' ? '!:' : ':'}${quote(option.value)}`,
      group: property.label ?? property.key,
    }));
  }
  const query = draft.trim().toLocaleLowerCase();
  return schema.properties.filter(property =>
    `${property.key} ${property.label ?? ''}`.toLocaleLowerCase().includes(query),
  ).flatMap(property => (property.operators ?? ['eq', 'neq']).map(operator => ({
    value: `${property.key}${operator === 'neq' ? '!:' : ':'}`,
    label: `${property.label ?? property.key}${operator === 'neq' ? ' ≠' : ':'}`,
    group: 'Filter by',
  })));
});
const hint = $derived(schema.textSearch?.literalOnly
  ? `Enter searches ${schema.textSearch.label ?? 'text'}. Tab moves to the next control.`
  : `${schema.textSearch ? `Enter searches ${schema.textSearch.label ?? 'text'}. ` : ''}Use the suggestions or type your own key:value. Where supported, use key!:value to exclude. Tab moves to the next control.`);
const placeholder = $derived(schema.textSearch
  ? schema.textSearch.label ?? 'Search text or add a filter…'
  : 'Add a filter…');
function quote(value: string): string {
  return !value || /[\s'"\\]/u.test(value) ? JSON.stringify(value) : value;
}
async function focusInput() {
  await tick();
  const focused = document.activeElement;
  if (focused && focused !== document.body && !control?.contains(focused)) return;
  input?.focus();
}
async function commit(raw: string) {
  if (blocked || !raw.trim()) return;
  const completion = options.find(option => option.value === raw && raw.endsWith(':'));
  if (completion) {
    draft = raw;
    error = '';
    open = true;
    return;
  }
  if (!schema.textSearch && !raw.includes(':') && options.length) {
    draft = options[0].value;
    error = '';
    open = true;
    return;
  }
  draft = raw;
  try {
    const token = raw.trimStart().match(/^([^\s:!'"\\]+)(!:|:)/u);
    const textSearch = !!schema.textSearch && (schema.textSearch.literalOnly || !token);
    const condition = schema.textSearch && textSearch
      ? { key: schema.textSearch.key, operator: 'eq' as const, value: raw.trim() }
      : parseFilterInput(raw, schema.properties);
    const property = schema.properties.find(property => property.key === condition.key);
    const issue = validateFilterCondition(condition, property);
    if (issue) throw new Error(issue);
    error = '';
    submitting = true;
    if (await onadd(condition, textSearch)) {
      draft = '';
      open = false;
    }
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'The filter could not be applied. Try again.';
  } finally {
    submitting = false;
    await focusInput();
  }
}
async function remove(key: string) {
  if (!blocked && await onremove(key)) await focusInput();
}
async function clear() {
  if (blocked) return;
  if (!filters.length || await onclear()) {
    draft = '';
    error = '';
    open = false;
    await focusInput();
  }
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Backspace' && !draft && filters.length) {
    const buttons = control?.querySelectorAll<HTMLButtonElement>('[data-remove-filter]');
    const last = buttons?.item(buttons.length - 1);
    if (last) { event.preventDefault(); open = false; last.focus(); }
  }
}
</script>

<div class="token-filter-input">
  <div class="token-control" class:invalid={!!error} class:disabled={blocked} bind:this={control}
    role="group" aria-label={`${label} search and applied filters`}>
    <Icon name="search" size={14}/>
    {#if filters.length}
      <div class="token-chips" role="group" aria-label="Applied filters">
        {#each filters as filter (filter.key)}
          <span class="filter-pill" class:invalid={!!filter.error} title={filter.error}>
            <span>{filter.label}{filter.operator === 'neq' ? ' ≠ ' : ': '}{#each filter.values ?? [filter.value] as value, index}
              {#if index > 0}<strong class="filter-or">{' '}OR{' '}</strong>{/if}<b title={value}>{truncateFilterValue(value)}</b>
            {/each}</span>
            {#if filter.removable !== false}
              <button type="button" data-remove-filter disabled={blocked}
                aria-label={`Remove ${filter.label} ${filter.operator === 'neq' ? 'exclusion' : 'filter'} ${filter.value}`}
                onclick={() => { void remove(filter.key); }}>×</button>
            {/if}
            {#if filter.error}<span class="sr-only">{filter.error}</span>{/if}
          </span>
        {/each}
      </div>
    {/if}
    <div class="token-entry">
      <Combobox {label} showLabel={false} value={draft} {options} bind:open bind:element={input}
        variant="tokens" disabled={blocked} allowCustom commitOnBlur={false}
        match={() => true} exactMatch={(option, query) => option.value === query}
        listLabel={context ? `Choose ${context.property?.label ?? context.key}` : 'Choose a filter'}
        {placeholder} invalid={!!error} describedBy={`${id}-hint${error ? ` ${id}-error` : ''}`}
        emptyLabel={context ? 'Enter a filter value' : schema.textSearch ? 'Enter text to search' : 'Type key:value to add a filter'}
        onsearch={value => { draft = value; error = ''; }} onchange={commit} onkeydown={keydown}/>
    </div>
    {#if filters.length || draft}
      <button class="filter-clear" type="button" disabled={blocked} onclick={() => { void clear(); }}>Clear all</button>
    {/if}
  </div>
  <span class="sr-only" id={`${id}-hint`}>{hint} Backspace in an empty input focuses the last filter’s remove button.</span>
  <span class="sr-only" role="status">{filters.length ? `${filters.length} applied filter${filters.length === 1 ? '' : 's'}.` : 'No filters applied.'}</span>
  {#if error}<small id={`${id}-error`} class="error" role="alert">{error}</small>{/if}
</div>

<style>
.token-filter-input { min-width: 0; }
.token-control {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  box-sizing: border-box;
  height: var(--control-height);
  min-width: 0;
  padding-inline: var(--input-padding-inline);
  border: var(--control-border-width) solid var(--control-border);
  border-radius: var(--control-radius);
  background: var(--surface);
}
.token-control > :global(svg) { flex-shrink: 0; }
.token-control:focus-within { border-color: var(--control-focus-ring-color); box-shadow: var(--control-focus-ring); }
.token-control.invalid { border-color: var(--danger); }
.token-control.disabled { background: var(--surface-sunken); }
.token-entry { flex: 1 0 12ch; min-width: 0; }
.token-chips {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
  height: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.filter-pill { flex: 0 0 auto; white-space: nowrap; }
.filter-pill button { flex-shrink: 0; }
.filter-pill.invalid { border-color: var(--danger); background: var(--danger-bg); color: var(--danger); }
.filter-or { color: var(--ink); white-space: pre; }
.filter-clear { flex-shrink: 0; padding: 0; white-space: nowrap; }
.error { display: block; margin-top: var(--space-1); color: var(--danger); font-size: var(--font-size-nested); }
button:focus-visible { outline: var(--control-focus-outline); outline-offset: -2px; }
</style>
