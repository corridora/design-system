<script lang="ts">
  import { onDestroy, type ComponentProps, type Snippet } from "svelte";
  import Filter from "./Filter.svelte";
  import Icon from "./Icon.svelte";
  import LogoutForm from "./LogoutForm.svelte";
  import AccountMenu from './AccountMenu.svelte';
  import Tooltip from "./Tooltip.svelte";
  import { useShell } from '../shell-context';
  import { useHeaderMeasurements } from '../header-measurements';
  let {
    eyebrow = "",
    trail,
    title,
    description = "",
    actions,
    help,
    search = $bindable(""),
    searchAction = "",
    onSearch,
    displayName = "",
    email = "",
    avatarUrl = "",
    profileHref,
    showSearch = false,
    quickSearchHref,
    quickSearchLabel = "Search or ask",
    persistState = true,
    onLogout,
    onLoggedOut,
    logoutAction,
  }: {
    eyebrow?: string;
    /** Breadcrumb before the page title (area › page); defaults to the eyebrow's parts. */
    trail?: string[];
    title: string;
    description?: string;
    actions?: Snippet;
    help?: Snippet;
    search?: string;
    searchAction?: string;
    onSearch?: (query: string) => void;
    displayName?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
    profileHref?: string;
    showSearch?: boolean;
    /** A top-bar "Search or ask" entry that links to the search or ask page. */
    quickSearchHref?: string;
    quickSearchLabel?: string;
    persistState?: boolean;
    onLogout?: ComponentProps<typeof LogoutForm>["onSubmit"];
    onLoggedOut?: () => void;
    logoutAction?: string;
  } = $props();
  const crumbs = $derived(trail ?? (eyebrow ? eyebrow.split(/\s*(?:->|>)\s*/).filter(Boolean) : []));
  const shell = useShell();
  const measurement = useHeaderMeasurements()?.register();
  onDestroy(() => measurement?.destroy());
  let headerHeight = $state<number>();
  $effect(() => {
    if (headerHeight !== undefined) {
      shell?.setHeaderHeight(headerHeight);
      measurement?.update(headerHeight);
    }
  });

  function submitSearch(event: SubmitEvent) {
    const query = search.trim();
    if (!query || (!onSearch && !searchAction)) {
      event.preventDefault();
      return;
    }
    if (onSearch) {
      event.preventDefault();
      onSearch(query);
    }
  }
</script>

<header class="cx-page-header" bind:offsetHeight={headerHeight} class:topbar--platform={shell?.navigationView === 'platform'} class:topbar--system={shell?.navigationView === 'system'}>
  {#if shell}
    <button type="button" class="mobile-toggle" aria-label="Toggle navigation" aria-expanded={shell.expanded} onclick={() => shell.toggle()}><Icon name="menu"/></button>
  {/if}
  <nav class="header-crumbs" aria-label="Breadcrumb">
    {#each crumbs as crumb}<span class="crumb" title={crumb}>{crumb}</span><Icon name="chevron" size={14}/>{/each}
    <span class="crumb crumb-current" aria-current="page">{title}</span>
  </nav>
  {#if quickSearchHref || showSearch || actions}
  <div class="header-tools">
    {#if quickSearchHref}
      <a class="header-quick-search" href={quickSearchHref}><Icon name="search" size={14}/><span>{quickSearchLabel}</span><kbd aria-hidden="true">⌘K</kbd></a>
    {/if}
    {#if showSearch}
    <form class="header-search" role="search" aria-label="General search" action={searchAction} method="GET" onsubmit={submitSearch}>
      <Filter inputType="search" name="q" label="Search everywhere" placeholder="Search everywhere…"
        showLabel={false} bind:value={search} required/>
      <button type="submit" class="header-search-submit" aria-label="Submit general search"><Icon name="search" size={16}/></button>
    </form>
    {/if}
    {#if actions}<div class="header-actions">{@render actions()}</div>{/if}
  </div>
  {/if}
  <div class="header-account">
    <AccountMenu account={shell?.account ?? { name: displayName, email, avatarUrl, profileHref, onLogout, onLoggedOut, logoutAction }} persistState={shell?.persistState ?? persistState}/>
  </div>
</header>
<div class="page-heading">
  <h1>{title}</h1>
  {#if description}
    <span class="heading-description"><Tooltip content={description} label={`About ${title}`} /></span>
  {/if}
  {#if help}<sup class="heading-help">{@render help()}</sup>{/if}
</div>

<style>
  /* Slim app top bar: breadcrumb, search or ask, page actions, then the account menu. */
  .cx-page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-4);
    min-height: var(--app-topbar-height);
    box-sizing: border-box;
    border-bottom: var(--control-border-width) solid var(--line);
    background: var(--app-topbar-bg);
    padding: 0 var(--space-6);
    margin-bottom: var(--space-6);
  }
  :global(.cx-shell) .cx-page-header {
    margin: calc(-1 * var(--space-6)) calc(-1 * var(--space-6)) var(--space-6);
  }
  .topbar--platform {
    background: var(--header-platform-bg);
  }
  .topbar--system {
    background: var(--header-system-bg);
  }
  .mobile-toggle {
    display: none;
  }
  .header-crumbs {
    display: flex;
    align-items: center;
    flex: 1 1 0%;
    gap: var(--crumbs-gap);
    min-width: 0;
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
    color: var(--muted);
    white-space: nowrap;
  }
  .header-crumbs > :global(svg) {
    flex-shrink: 0;
  }
  .crumb {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .crumb-current {
    flex-shrink: 0;
    max-width: 60%;
    color: var(--ink);
    font-weight: var(--font-weight-label);
  }
  .topbar--system .header-crumbs,
  .topbar--system .crumb-current {
    color: var(--ink);
  }
  /* Page heading (brand pack .ap-hd / .ap-h1) in the content area. */
  .page-heading {
    display: flex;
    align-items: baseline;
    min-width: 0;
    margin-bottom: var(--page-heading-gap);
    color: var(--ink);
  }
  .page-heading h1 {
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-display);
    font-size: var(--page-heading-size, var(--font-size-page-title));
    font-weight: var(--display-weight);
    line-height: var(--line-height-page-title);
    letter-spacing: var(--display-track);
    color: inherit;
  }
  .heading-help {
    display: inline-flex;
    align-self: flex-start;
    flex-shrink: 0;
    margin-left: var(--space-2);
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: 1;
    letter-spacing: normal;
  }
  .heading-description {
    display: inline-flex;
    align-self: center;
    flex-shrink: 0;
    margin-left: var(--space-2);
    color: var(--muted);
    letter-spacing: normal;
  }
  .header-tools {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    flex: 0 1 auto;
    margin-inline-start: auto;
    min-width: 0;
    gap: var(--space-2);
    padding-block: var(--topbar-padding-block);
  }
  .header-quick-search {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    box-sizing: border-box;
    width: var(--app-search-width);
    max-width: 100%;
    height: var(--control-height-sm);
    padding: 0 var(--space-1) 0 var(--input-padding-inline-sm);
    border: 1px solid var(--line-strong);
    border-radius: var(--control-radius);
    background: var(--surface);
    color: var(--muted);
    font-size: var(--font-size-ui);
    text-decoration: none;
    box-shadow: var(--shadow-xs);
  }
  .header-quick-search:hover {
    border-color: var(--control-border);
    color: var(--ink);
  }
  .header-quick-search:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }
  .header-quick-search > span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .header-quick-search kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: var(--kbd-height);
    padding: 0 var(--space-1);
    border: 1px solid var(--line-strong);
    border-bottom-width: 2px;
    border-radius: var(--radius-sm);
    background: var(--kbd-bg);
    color: var(--kbd-ink);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
  }
  .header-search {
    display: flex;
    align-items: center;
    flex: 1 1 200px;
    max-width: 320px;
    min-width: 0;
    gap: 6px;
  }
  .header-search-submit {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 30px;
    min-height: 28px;
    padding: 4px;
    border: 1px solid var(--line);
    border-radius: var(--control-radius);
    background: var(--surface);
    color: var(--ink);
  }
  .header-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    min-width: 0;
    gap: var(--space-2);
  }
  .header-actions :global(:is(button, .btn-secondary, a.button)) {
    min-height: var(--control-height-sm);
    height: var(--control-height-sm);
    padding-block: 0;
    padding-inline: var(--button-padding-inline-sm);
    font-size: var(--font-size-ui);
  }
  .header-account {
    flex-shrink: 0;
    margin-inline-start: auto;
    padding-block: 1px;
  }
  @media (max-width: 700px) {
    .cx-page-header {
      flex-wrap: wrap;
      padding-inline: var(--space-4);
      gap: var(--space-3);
    }
    .mobile-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--control-height-compact);
      height: var(--control-height-compact);
      padding: 0;
      border: 1px solid var(--line-strong);
      border-radius: var(--control-radius);
      background: var(--surface);
      color: var(--ink);
      cursor: pointer;
    }
    .mobile-toggle:hover {
      background: var(--button-hover-bg);
    }
    .mobile-toggle:focus-visible {
      outline: 2px solid var(--focus);
      outline-offset: 2px;
    }
    .header-quick-search {
      width: auto;
    }
    .header-quick-search > span,
    .header-quick-search kbd {
      display: none;
    }
    .header-tools {
      order: 1;
      flex-basis: 100%;
      padding-top: 0;
    }
    .header-search {
      max-width: none;
    }
  }
</style>
