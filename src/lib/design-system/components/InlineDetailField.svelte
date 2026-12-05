<script lang="ts">
  import InlineDetailField from "./InlineDetailField.svelte";
  import Tooltip from "./Tooltip.svelte";
  import {
    inlineScalar,
    isInlineContainer,
    resolveInlineValue,
    type InlineContainer,
  } from "../inline-detail.js";
  import type { Snippet } from "svelte";

  let {
    name,
    value = undefined,
    path = "",
    ancestors = [],
    children,
  }: {
    name: string;
    value?: unknown;
    path?: string;
    ancestors?: InlineContainer[];
    children?: Snippet;
  } = $props();
  const resolved = $derived(resolveInlineValue(value));
  const container = $derived(
    isInlineContainer(resolved.value) ? resolved.value : null,
  );
  const circular = $derived(
    container !== null && ancestors.includes(container),
  );
  const structured = $derived(!children && container !== null && !circular);
  const array = $derived(Array.isArray(container));
  const keys = $derived(container && !array ? Object.keys(container) : []);
  const count = $derived(array ? (container as unknown[]).length : keys.length);
  const fullPath = $derived(path || name);
  let open = $state(false);
  let limit = $state(50);
  $effect(() => {
    value;
    open = false;
    limit = 50;
  });
  const entries = $derived.by(() => {
    if (!open || !container || circular) return [];
    return Array.from({ length: Math.min(count, limit) }, (_, index) => {
      const key = array ? String(index) : keys[index];
      return {
        key,
        name: array ? `[${index}]` : key,
        value: (container as Record<string, unknown>)[key],
        path: array ? `${fullPath}[${index}]` : `${fullPath}.${key}`,
      };
    });
  });
</script>

<tr class="inline-detail-field" class:structured>
  {#if !structured}
    <td class="inline-detail-name">
      <Tooltip content={name} overflowOnly>
        {#snippet trigger(attributes)}<button
            class="detail-property"
            type="button"
            aria-label={fullPath}
            {...attributes}>{name}</button
          >{/snippet}
      </Tooltip>
    </td>
    <td class="inline-detail-value">
      {#if children}
        <div class="detail-value">{@render children()}</div>
      {:else}
        <strong
          class="detail-value"
          class:missing={resolved.value === null ||
            resolved.value === undefined ||
            circular}
          >{circular
            ? "[Circular reference]"
            : inlineScalar(resolved.value)}{#if resolved.value === ""}<span
              class="sr-only">Empty string</span
            >{/if}</strong
        >
      {/if}
    </td>
  {:else if container !== null && !circular}
    <td colspan="2" class="inline-detail-structured">
      <details class="inline-detail-container" bind:open>
        <summary
          aria-label={`${fullPath}: ${array ? "array" : "object"}, ${count} ${array ? "items" : "properties"}`}
        >
          <span class="detail-shape">
            <Tooltip content={name} overflowOnly>
              {#snippet trigger(attributes)}<span
                  class="detail-property"
                  {...attributes}>{name}</span
                >{/snippet}
            </Tooltip>
            {array ? "[" : "{"}
            {count}
            {array
              ? count === 1
                ? "item"
                : "items"
              : count === 1
                ? "property"
                : "properties"}
            {array ? "]" : "}"}</span
          >
          {#if resolved.encoded}<span class="detail-encoded">JSON string</span
            >{/if}
        </summary>
        {#if open}
          <div class="detail-children">
            <table
              class="inline-detail-table"
              aria-label={`${fullPath} ${array ? "items" : "properties"}`}
            >
              <colgroup
                ><col class="inline-detail-name-column" /><col /></colgroup
              >
              <tbody>
                {#each entries as child (child.key)}
                  <InlineDetailField
                    name={child.name}
                    value={child.value}
                    path={child.path}
                    ancestors={[...ancestors, container]}
                  />
                {:else}<tr
                    ><td colspan="2" class="inline-detail-empty"
                      >{array ? "Empty array" : "Empty object"}</td
                    ></tr
                  >{/each}
                {#if count > limit}<tr
                    ><td colspan="2"
                      ><button
                        type="button"
                        class="detail-more"
                        onclick={() => (limit += 50)}
                        >Show {Math.min(50, count - limit)} more
                        <span>({count - limit} remaining)</span></button
                      ></td
                    ></tr
                  >{/if}
              </tbody>
            </table>
          </div>
        {/if}
      </details>
    </td>
  {/if}
</tr>
