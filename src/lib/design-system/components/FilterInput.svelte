<script lang="ts">
import { parseFilterInput, type FilterCondition, type FilterProperty } from "../filter-state";
import Combobox from "./Combobox.svelte";

let {
  properties = [],
  label = "Add filter",
  hint = "Enter adds one pair. Values for the same property match with OR.",
  placeholder = 'service:api or service!:"background worker"',
  showLabel = true,
  disabled = false,
  onadd,
  onvaliditychange,
  onpendingchange,
}: {
  properties?: FilterProperty[];
  label?: string;
  hint?: string;
  placeholder?: string;
  showLabel?: boolean;
  disabled?: boolean;
  /** Resolve false to keep the input when applying the filter fails. */
  onadd?: (condition: FilterCondition) => void | boolean | Promise<void | boolean>;
  onvaliditychange?: (valid: boolean) => void;
  onpendingchange?: (pending: boolean) => void;
} = $props();
const uid = $props.id();
let draft = $state("");
let error = $state("");
let submitting = $state(false);
let open = $state(false);
const options = $derived(
  draft.includes(":")
    ? []
    : properties
        .filter((property) =>
          `${property.key} ${property.label ?? ""}`.toLowerCase().includes(draft.toLowerCase()),
        )
        .map((property) => ({ value: `${property.key}:`, label: property.key })),
);
function setError(message: string) {
  error = message;
  onvaliditychange?.(!message);
}
async function commit(value: string) {
  if (disabled || submitting || !value.trim()) return;
  const completingProperty = options.some((option) => option.value === value);
  draft = value;
  onpendingchange?.(!!value.trim());
  if (completingProperty) {
    setError("");
    open = true;
    return;
  }
  try {
    const condition = parseFilterInput(value, properties);
    setError("");
    submitting = true;
    if (await onadd?.(condition) === false) {
      open = true;
      return;
    }
    draft = "";
    onpendingchange?.(false);
  } catch (failure) {
    setError(failure instanceof Error ? failure.message : "The filter could not be applied. Try again.");
    open = true;
  } finally {
    submitting = false;
  }
}
</script>

<div class="filter-input">
  <Combobox
    {label}
    {showLabel}
    value={draft}
    {options}
    disabled={disabled || submitting}
    bind:open
    allowCustom
    commitOnBlur={false}
    {placeholder}
    invalid={!!error}
    describedBy={error ? `${uid}-error` : hint ? `${uid}-hint` : undefined}
    onsearch={(value) => {
      draft = value;
      onpendingchange?.(!!value.trim());
      setError("");
    }}
    onchange={commit}
  />
  {#if hint}<small id={`${uid}-hint`}>{hint}</small>{/if}
  {#if error}
    <small id={`${uid}-error`} class="error" role="alert">{error}</small>
  {/if}
</div>

<style>
.filter-input {
  display: grid;
  gap: 6px;
  min-width: 0;
}
small {
  color: var(--muted);
  font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
}
.error {
  color: var(--danger);
}
</style>
