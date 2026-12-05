<script lang="ts">
  import Icon from './Icon.svelte';
  export interface ChatHistoryItem { id: string; title: string; href?: string; subtitle?: string; meta?: string; datetime?: string; badge?: string; group?: string; current?: boolean }
  let { items, label = 'Conversation history', emptyLabel = 'No conversations yet.' }: { items: ChatHistoryItem[]; label?: string; emptyLabel?: string } = $props();
  const groups = $derived.by(() => {
    const result: { name: string; items: ChatHistoryItem[] }[] = [];
    for (const item of items) {
      const name = item.group ?? '';
      const last = result.at(-1);
      if (last && last.name === name) last.items.push(item); else result.push({ name, items: [item] });
    }
    return result;
  });
</script>

<nav class="chat-history" aria-label={label}>
  {#if !items.length}<p class="empty">{emptyLabel}</p>{/if}
  {#each groups as group, index (`${index}:${group.name}`)}
    <section aria-label={group.name || label}>
      {#if group.name}<h4>{group.name}</h4>{/if}
      <ul>
        {#each group.items as item (item.id)}
          <li>
            <svelte:element this={item.href ? 'a' : 'div'} href={item.href} class="history-item" class:current={item.current} aria-current={item.href && item.current ? 'page' : undefined}>
              <span class="icon" aria-hidden="true"><Icon name="link" size={14}/></span>
              <span class="text">
                <strong>{item.title}</strong>
                {#if item.subtitle}<span class="subtitle">{item.subtitle}</span>{/if}
              </span>
              <span class="side">
                {#if item.badge}<span class="badge">{item.badge}</span>{/if}
                {#if item.meta}<time datetime={item.datetime}>{item.meta}</time>{/if}
              </span>
            </svelte:element>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</nav>

<style>
  .chat-history {
    display: grid;
    gap: var(--space-5);
    min-width: 0;
    container-type: inline-size;
    color: var(--ink);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  h4 {
    margin: 0 0 var(--space-2);
    padding-inline: var(--space-3);
    color: var(--muted);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-label);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .history-item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border: 1px solid transparent;
    border-radius: var(--radius-lg);
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    border-color: var(--line);
    background: var(--surface);
    box-shadow: var(--shadow-sm);
  }
  a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }
  .history-item.current {
    border-color: var(--selected-ink);
    background: var(--selected);
  }
  .icon {
    display: grid;
    place-items: center;
    width: var(--space-8);
    height: var(--space-8);
    border-radius: var(--radius);
    background: var(--surface-sunken, var(--bg));
    color: var(--ink);
  }
  .text {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }
  strong {
    font-family: var(--font-display, var(--font-sans));
    font-weight: var(--font-weight-label);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .subtitle {
    overflow: hidden;
    color: var(--muted);
    font-size: var(--font-size-nested);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .side {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--muted);
    font-size: var(--font-size-meta);
    white-space: nowrap;
  }
  .badge {
    padding: 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    color: var(--ink);
  }
  /* Narrow (phone): the badge and time drop under the text, so titles keep the full width and wrap to two lines. */
  @container (max-width: 480px) {
    .history-item { grid-template-columns: auto minmax(0, 1fr); align-items: start; }
    .side { grid-column: 2; }
    strong { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
  }
  .empty {
    margin: 0;
    padding: var(--space-6) var(--space-3);
    color: var(--muted);
    text-align: center;
  }
</style>
