<script lang="ts">
  import * as Activity from '../lib/design-system/chat-activity.ts';
  import ButtonGroup from '../lib/design-system/components/ButtonGroup.svelte';
  import ChatMessage from '../lib/design-system/components/ChatMessage.svelte';
  import Icon from '../lib/design-system/components/Icon.svelte';
  import TextField from '../lib/design-system/components/TextField.svelte';

  let { name, announce }: { name: string; announce: (value: string) => void } = $props();
  let phase = $state<'running' | 'completed' | 'error'>('running');
  let readerOpen = $state<boolean | undefined>(undefined);
  let detailsOpen = $state(false);
  let note = $state('Check connection pool saturation.');
  const status = $derived(phase === 'completed' ? undefined : phase === 'error' ? 'error' : 'running');
  const title = $derived(phase === 'completed' ? 'Queried database connection pressure' : phase === 'error' ? 'Failed to query database connection pressure' : 'Querying database connection pressure');
  const metadata = $derived(phase === 'running' ? 'In progress' : phase === 'error' ? 'Timed out' : '18 rows · 246 ms');

  function setPhase(value: typeof phase) {
    phase = value;
    announce(value === 'completed' ? 'Query completed. The open state you chose is preserved.' : value === 'error' ? 'Query failed. Expand the step to inspect the error.' : 'Query running.');
  }

  function restart() {
    phase = 'running';
    readerOpen = undefined;
    announce('Started a new demonstration run. Its active step is expanded.');
  }
</script>

{#snippet completedLine(label: string, description: string, icon = 'check')}
  <Activity.Line>
    <Activity.Icon><Icon name={icon} size={14} /></Activity.Icon>
    <Activity.Title>{label}</Activity.Title>
    <Activity.Description>{description}</Activity.Description>
  </Activity.Line>
{/snippet}

{#snippet queryDetail()}
  <div class="detail">
    <p class="detail-label">Metrics query · checkout-api · last hour</p>
    <pre><code>db.client.connection.count
group by db.connection.state</code></pre>
    {#if phase === 'error'}
      <p class="error">The metrics request timed out after 10 seconds. No new result was captured.</p>
    {:else if phase === 'completed'}
      <p>18 time-series rows returned. Active connections rose from 42 to 96 while the idle pool fell to 2.</p>
    {:else}
      <p>The request is running. This preview changes state only when you use the controls below.</p>
    {/if}
  </div>
{/snippet}

{#snippet liveStep()}
  <Activity.Collapsible open={readerOpen ?? phase === 'running'} onOpenChange={(open) => (readerOpen = open)}>
    <Activity.CollapsibleTrigger>
      <Activity.Line {status}>
        <Activity.Icon><Icon name={phase === 'error' ? 'errors' : phase === 'completed' ? 'check' : 'activity'} size={14} /></Activity.Icon>
        <Activity.Title>{title}</Activity.Title>
        <Activity.Description>{metadata}</Activity.Description>
      </Activity.Line>
    </Activity.CollapsibleTrigger>
    <Activity.CollapsibleContent>{@render queryDetail()}</Activity.CollapsibleContent>
  </Activity.Collapsible>
{/snippet}

{#snippet controls()}
  <ButtonGroup compact align="start" label="Activity demonstration controls">
    <button type="button" onclick={() => setPhase('completed')} disabled={phase === 'completed'}>Complete query</button>
    <button type="button" onclick={() => setPhase('error')} disabled={phase === 'error'}>Fail query</button>
    <button type="button" onclick={restart}>Restart</button>
  </ButtonGroup>
  <p class="hint">The active step starts open. Closing or opening it yourself takes precedence when its status changes.</p>
{/snippet}

<div class="activity-preview">
  {#if name === 'ChatActivity'}
    <ol class="conversation">
      <ChatMessage role="user"><p>Why did checkout latency increase?</p></ChatMessage>
      <ChatMessage role="assistant">
        <div class="overview">
          <p class="intro">Comparing request latency, connection pressure, and recent changes for <strong>checkout-api</strong>.</p>
          <Activity.Root role="list" aria-label="Investigation activity">
            <Activity.Item role="listitem">{@render completedLine('Searched slow checkout traces', '12 traces · 184 ms', 'traces')}</Activity.Item>
            <Activity.Item role="listitem">{@render liveStep()}</Activity.Item>
            <Activity.Item role="listitem">
              <Activity.Line status="pending">
                <Activity.Icon><Icon name="clock" size={14} /></Activity.Icon>
                <Activity.Title>Compare recent deployment changes</Activity.Title>
                <Activity.Description>Not started</Activity.Description>
              </Activity.Line>
            </Activity.Item>
            <Activity.Item role="listitem">
              <Activity.Collapsible>
                <Activity.CollapsibleTrigger>{@render completedLine('Captured 2 supporting sources', '2 sources', 'link')}</Activity.CollapsibleTrigger>
                <Activity.CollapsibleContent>
                  <Activity.Root role="list" aria-label="Supporting sources">
                    <Activity.Item role="listitem"><a href="/design-system/?component=TraceWaterfall" class="activity-link">{@render completedLine('Open the slow request waterfall', '842 ms', 'traces')}</a></Activity.Item>
                    <Activity.Item role="listitem"><a href="/design-system/?component=TimeSeriesChart" class="activity-link">{@render completedLine('Open the database connection chart', 'Last hour', 'metrics')}</a></Activity.Item>
                  </Activity.Root>
                </Activity.CollapsibleContent>
              </Activity.Collapsible>
            </Activity.Item>
          </Activity.Root>
          {@render controls()}
        </div>
      </ChatMessage>
    </ol>
  {:else if name === 'ChatActivityLine'}
    <Activity.Root role="list" aria-label="Activity status examples">
      <Activity.Item role="listitem">{@render completedLine('Queried checkout request latency', '246 ms')}</Activity.Item>
      <Activity.Item role="listitem"><Activity.Line status="running"><Activity.Icon name="activity"/><Activity.Title>Querying database connection pressure</Activity.Title><Activity.Description>Running</Activity.Description></Activity.Line></Activity.Item>
      <Activity.Item role="listitem"><Activity.Line status="error"><Activity.Icon name="errors"/><Activity.Title>Failed to load deployment markers</Activity.Title><Activity.Description>Timed out</Activity.Description></Activity.Line></Activity.Item>
      <Activity.Item role="listitem"><Activity.Line status="pending"><Activity.Icon name="clock"/><Activity.Title>Compare the previous hour</Activity.Title><Activity.Description>Not started</Activity.Description></Activity.Line></Activity.Item>
    </Activity.Root>
  {:else if name === 'ChatActivityIcon'}
    <Activity.Root role="list" aria-label="Activity icon examples">
      <Activity.Item role="listitem">{@render completedLine('Searched request traces', '12 results', 'traces')}</Activity.Item>
      <Activity.Item role="listitem">{@render completedLine('Queried metric series', '18 rows', 'metrics')}</Activity.Item>
      <Activity.Item role="listitem">{@render completedLine('Inspected captured log records', '4 records', 'logs')}</Activity.Item>
    </Activity.Root>
    <p class="hint">Icons are decorative. Each title states what happened without relying on its icon or color.</p>
  {:else if name === 'ChatActivityTitle'}
    <div class="narrow">
      <Activity.Root role="list" aria-label="Long activity titles">
        <Activity.Item role="listitem">{@render completedLine('Compared checkout-api database connection utilization against the previous hour across all production instances', '246 ms', 'metrics')}</Activity.Item>
        <Activity.Item role="listitem">
          <Activity.Collapsible>
            <Activity.CollapsibleTrigger><Activity.Line><Activity.Icon name="search"/><Activity.Title>Read the full captured query behind this intentionally long activity title</Activity.Title><Activity.Description>12 rows</Activity.Description></Activity.Line></Activity.CollapsibleTrigger>
            <Activity.CollapsibleContent><p>The title stays compact. Expandable content can show the full query, captured output, and related context without truncation.</p></Activity.CollapsibleContent>
          </Activity.Collapsible>
        </Activity.Item>
      </Activity.Root>
    </div>
    <p class="hint">This example constrains the width so the title truncates while metadata remains readable.</p>
  {:else if name === 'ChatActivityDescription'}
    <Activity.Root role="list" aria-label="Activity metadata examples">
      <Activity.Item role="listitem">{@render completedLine('Searched request traces', '12 results · 184 ms', 'traces')}</Activity.Item>
      <Activity.Item role="listitem">{@render completedLine('Captured the error response', 'HTTP 503', 'errors')}</Activity.Item>
      <Activity.Item role="listitem">{@render completedLine('Saved investigation evidence', '5 evidence cards', 'check')}</Activity.Item>
    </Activity.Root>
    <p class="hint">Descriptions hold durations, counts, or short context. They remain visible when a long title truncates.</p>
  {:else if name === 'ChatActivityItem'}
    <Activity.Root role="list" aria-label="Ordered investigation work">
      <Activity.Item role="listitem">{@render completedLine('1. Selected the investigation scope', 'Last hour', 'filter')}</Activity.Item>
      <Activity.Item role="listitem">{@render completedLine('2. Captured matching request traces', '12 results', 'traces')}</Activity.Item>
      <Activity.Item role="listitem"><a href="/design-system/?component=TraceWaterfall" class="activity-link">{@render completedLine('3. Open the captured waterfall', 'View evidence', 'arrow-right')}</a></Activity.Item>
    </Activity.Root>
  {:else}
    <Activity.Root role="list" aria-label="Expandable activity examples">
      <Activity.Item role="listitem">{@render liveStep()}</Activity.Item>
      <Activity.Item role="listitem">
        <Activity.Collapsible bind:open={detailsOpen}>
          <Activity.CollapsibleTrigger>{@render completedLine('Captured analyst note', detailsOpen ? 'Expanded' : 'Collapsed', 'edit')}</Activity.CollapsibleTrigger>
          <Activity.CollapsibleContent forceMount hidden={!detailsOpen}>
            <div class="detail"><TextField label="Captured note" name="activity_note" bind:value={note}/><p class="hint">Mounted content preserves the edited note when you close and reopen the row.</p></div>
          </Activity.CollapsibleContent>
        </Activity.Collapsible>
      </Activity.Item>
      <Activity.Item role="listitem">
        <Activity.Collapsible disabled>
          <Activity.CollapsibleTrigger>{@render completedLine('Additional output is unavailable', 'Unavailable', 'lock')}</Activity.CollapsibleTrigger>
          <Activity.CollapsibleContent><p>This disabled disclosure cannot be opened.</p></Activity.CollapsibleContent>
        </Activity.Collapsible>
      </Activity.Item>
      <Activity.Item role="listitem">
        <Activity.Collapsible>
          <Activity.CollapsibleTrigger>{@render completedLine('Archived request identifier', 'Searchable detail', 'search')}</Activity.CollapsibleTrigger>
          <Activity.CollapsibleContent hiddenUntilFound>
            <p>Request identifier: <code>checkout-query-184</code>. Browser find-in-page can reveal this receipt while its row is closed.</p>
          </Activity.CollapsibleContent>
        </Activity.Collapsible>
      </Activity.Item>
    </Activity.Root>
    {@render controls()}
  {/if}
</div>

<style>
  .activity-preview { display: grid; gap: var(--space-4); width: 100%; max-width: 760px; min-width: 0; }
  .conversation { display: grid; gap: var(--space-5); margin: 0; padding: 0; list-style: none; }
  .overview { display: grid; gap: var(--space-4); min-width: 0; }
  .intro { margin: 0; color: var(--ink); font-size: var(--font-size-ui); line-height: var(--line-height-ui); }
  .hint { margin: 0; color: var(--muted); font-size: var(--font-size-nested); line-height: var(--line-height-nested); }
  .detail { display: grid; gap: var(--space-3); min-width: 0; }
  .detail p { margin: 0; overflow-wrap: anywhere; }
  .detail-label { color: var(--muted); font-size: var(--font-size-meta); line-height: var(--line-height-meta); }
  .detail pre { margin: 0; padding: var(--space-3); border: 1px solid var(--line); border-radius: var(--radius); color: var(--ink); background: var(--code-bg); font-family: var(--font-mono); font-size: var(--font-size-code); line-height: var(--line-height-code); white-space: pre-wrap; overflow-wrap: anywhere; }
  .detail .error { color: var(--danger); }
  .activity-link { display: block; width: fit-content; max-width: 100%; color: inherit; text-decoration: none; }
  .activity-link:hover { text-decoration: none; }
  .activity-link:focus-visible { outline: var(--control-focus-outline); outline-offset: var(--control-focus-offset); border-radius: var(--radius-sm); }
  .narrow { width: 100%; max-width: 420px; min-width: 0; }
</style>
