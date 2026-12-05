<script lang="ts">
import { booleanFilterError, type FilterCondition, type FilterProperty } from "../filter-state";
import CheckboxField from "./CheckboxField.svelte";

let {
  properties = [],
  conditions = [],
  label = "",
  disabled = false,
  onchange,
}: {
  properties?: FilterProperty[];
  conditions?: FilterCondition[];
  label?: string;
  disabled?: boolean;
  onchange?: (conditions: FilterCondition[]) => void;
} = $props();
function toggle(key: string, checked: boolean) {
  const next = conditions.filter(
    (condition) =>
      !(condition.key === key && condition.operator === "eq" && condition.value === true),
  );
  onchange?.(checked ? [...next, { key, operator: "eq", value: true }] : next);
}
</script>

<fieldset {disabled}>
  <legend>{label}</legend>
  <div class="checkboxes">
    {#each properties.filter((property) => property.type === "boolean") as property (property.key)}
      {@const error = booleanFilterError(property, conditions)}
      <div class:invalid={!!error}>
        <CheckboxField
          label={property.label ?? property.key}
          {disabled}
          {error}
          checked={conditions.some(
            (condition) =>
              condition.key === property.key &&
              condition.operator === "eq" &&
              condition.value === true,
          )}
          onchange={(checked) => toggle(property.key, checked)}
        />
      </div>
    {/each}
  </div>
</fieldset>

<style>
fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: var(--space-2);
  color: var(--muted);
  font-size: var(--font-size-ui);
}
.checkboxes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
}
.invalid :global(label) {
  color: var(--danger);
}
.invalid :global(input) {
  border-color: var(--danger);
}
</style>
