<script lang="ts">
  import CheckboxField from './CheckboxField.svelte';
  import Icon from './Icon.svelte';
  type Entry = { author: string; description: string; context?: string; hidden?: boolean };
  type Messages = {
    /** Templates with {number}, {visible}, {hidden} and {total} placeholders. */
    showEntry: string; hideEntry: string; count: string; hiddenStatus?: string; restoredStatus?: string;
  };
  let {
    viewLabel,
    showHiddenLabel,
    listLabel,
    entries,
    messages,
    emptyMessage = '',
    historyLabel = '',
    showHidden = $bindable(false),
  }: {
    /** Whose curated view this is, e.g. "Maya’s view". */
    viewLabel: string; showHiddenLabel: string; listLabel: string;
    /** Numbered Thread entries; hidden ones start hidden from this view but stay in the source history. */
    entries: readonly Entry[]; messages: Messages; emptyMessage?: string; historyLabel?: string; showHidden?: boolean;
  } = $props();

  const format = (template: string, values: Record<string, string | number>) =>
    template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));

  // Entries the reader has toggled in this view; the rest keep their initial hidden flag.
  let toggled = $state<Record<number, boolean>>({});
  const hidden = $derived(entries.map((entry, index) => toggled[index] ?? !!entry.hidden));
  let status = $state('');
  const visibleCount = $derived(hidden.filter(value => !value).length);
  const countLabel = $derived(format(messages.count, { visible: visibleCount, hidden: entries.length - visibleCount, total: entries.length }));

  function toggle(index: number) {
    const hiding = !hidden[index];
    toggled[index] = hiding;
    const template = hiding ? messages.hiddenStatus : messages.restoredStatus;
    status = template ? format(template, { number: index + 1 }) : '';
  }
</script>

<div class="thread-timeline">
  <div class="timeline-head">
    <b>{viewLabel}</b>
    <span class="timeline-toggle"><CheckboxField label={showHiddenLabel} bind:checked={showHidden} /></span>
  </div>
  <div class="timeline-body">
    <ol aria-label={listLabel}>
      {#each entries as entry, index}
          <li class:is-hidden={hidden[index]} hidden={hidden[index] && !showHidden}>
            <span class="timeline-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <div>
              <strong>{entry.author}</strong>
              <p>{entry.description}</p>
              {#if entry.context}<small>{entry.context}</small>{/if}
            </div>
            <button type="button" class="timeline-entry-toggle" onclick={() => toggle(index)}
              aria-label={format(hidden[index] ? messages.showEntry : messages.hideEntry, { number: index + 1 })}>
              <Icon name={hidden[index] ? 'plus' : 'minus'} size={14} />
            </button>
          </li>
      {/each}
    </ol>
    {#if emptyMessage}<p class="timeline-empty" hidden={visibleCount !== 0 || showHidden}>{emptyMessage}</p>{/if}
  </div>
  <div class="timeline-foot"><span>{countLabel}</span>{#if historyLabel}<span>{historyLabel}</span>{/if}</div>
  <p class="visually-hidden" role="status">{status}</p>
</div>

<style>
  /* Brand-pack .hp-tl: navy view header, numbered entries, sunken footer. */
  .thread-timeline {
    overflow: hidden;
    background: var(--surface);
    border: var(--control-border-width) solid var(--line-strong);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
  }
  .timeline-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-5);
    background: var(--marketing-navy);
    color: var(--marketing-navy-ink);
    font-size: var(--font-size-ui);
  }
  /* Re-point CheckboxField's tokens for the navy header. */
  .timeline-toggle {
    --ink: var(--marketing-navy-ink);
    --surface: transparent;
    --control-border: var(--marketing-navy-muted);
    --button-primary-bg: var(--marketing-navy-ink);
    --button-primary-ink: var(--marketing-navy);
  }
  .timeline-toggle :global(label) { font-size: var(--font-size-ui); }
  ol { list-style: none; margin: 0; padding: var(--space-1) var(--space-5); }
  li {
    display: grid;
    grid-template-columns: var(--space-8) minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: start;
    padding: var(--space-4) 0;
    border-bottom: var(--control-border-width) solid var(--line);
  }
  li:last-child { border-bottom: 0; }
  li[hidden], .timeline-empty[hidden] { display: none; }
  li.is-hidden { opacity: 0.6; }
  li.is-hidden strong, li.is-hidden p { text-decoration: line-through; text-decoration-color: var(--line-strong); }
  .timeline-number { padding-top: calc(var(--space-1) / 2); color: var(--link); font-family: var(--font-mono); font-size: var(--font-size-nested); font-weight: 600; }
  strong { display: block; color: var(--ink); font-size: var(--font-size-ui); font-weight: 600; }
  p { margin: calc(var(--space-1) / 2) 0 0; color: var(--ink); font-size: var(--font-size-ui); line-height: var(--line-height-small); }
  small { display: block; margin-top: var(--space-2); color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-meta); }
  .timeline-entry-toggle {
    display: inline-grid;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    padding: 0;
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--muted);
    cursor: pointer;
  }
  .timeline-entry-toggle:hover { color: var(--ink); border-color: var(--line-strong); }
  .timeline-entry-toggle:focus-visible { outline: var(--control-focus-outline); outline-offset: var(--control-focus-offset); }
  .timeline-empty { padding: var(--space-6) var(--space-5); color: var(--muted); }
  .timeline-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-5);
    border-top: var(--control-border-width) solid var(--line);
    background: var(--surface-sunken);
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
