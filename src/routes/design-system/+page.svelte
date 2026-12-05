<script lang="ts">
  import { Button, DataTable, Modal, Panel, StatusBadge, Tabs, TextField, ThemeSwitcher } from '../../lib/index';
  import type { TableColumn } from "../../lib/design-system/types";
  import FoundationPage from '../../gallery/FoundationPage.svelte';
  import { foundations } from '../../gallery/foundations';
  import ChatActivityPreview from '../../gallery/ChatActivityPreview.svelte';

  const tabs = [
    { id: 'components', label: 'Components' },
    { id: 'activity', label: 'Chat activity' },
    ...foundations.map(foundation => ({ id: foundation.id, label: foundation.name })),
  ];
  const rows = [
    { method: 'GET', path: '/example', status: 200 },
    { method: 'POST', path: '/example', status: 202 },
  ];
  const columns: TableColumn<(typeof rows)[number]>[] = [
    { key: 'method', label: 'Method' },
    { key: 'path', label: 'Path' },
    { key: 'status', label: 'Status' },
  ];
  let tab = $state('components');
  let showDialog = $state(false);
  let label = $state('Sample');
  let announcement = $state('');
</script>

<svelte:head>
  <title>Corridora component gallery</title>
  <meta name="description" content="Svelte controls, styles, themes, and typography." />
</svelte:head>

<main>
  <header class="title">
    <h1>Corridora component gallery</h1>
    <ThemeSwitcher />
  </header>
  <Tabs {tabs} bind:value={tab} label="Component examples">
    {#snippet panel(item)}
      {#if item.id === 'components'}
        <Panel title="Fields and actions">
          <TextField label="Label" bind:value={label} />
          <Button tone="primary" onclick={() => showDialog = true}>Preview dialog</Button>
          <StatusBadge tone="good" label={label || 'Ready'} />
        </Panel>
        <Panel title="Request table" variant="table">
          <DataTable {rows} {columns} label="Synthetic requests" />
        </Panel>
      {:else if item.id === 'activity'}
        <ChatActivityPreview name="ChatActivity" announce={value => announcement = value} />
        <p role="status">{announcement}</p>
      {:else}
        {@const foundation = foundations.find(entry => entry.id === item.id)}
        {#if foundation}<FoundationPage {foundation} openComponent={() => tab = 'components'} />{/if}
      {/if}
    {/snippet}
  </Tabs>
  <Modal bind:open={showDialog} title="Example dialog"><p>Shared controls can be rendered in any host application.</p></Modal>
</main>

<style>
  main { max-width: 72rem; margin: 0 auto; padding: var(--space-6); }
  .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
  main :global(.panel + .panel) { margin-top: var(--space-4); }
</style>
