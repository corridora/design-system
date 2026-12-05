<script lang="ts">
  import Wordmark from './Wordmark.svelte';
  import { onDestroy, onMount, tick } from 'svelte';
  import { useRequestActivity, WAIT_FOR_DATA } from '../request-activity.svelte.js';
  const activity = useRequestActivity();
  import Icon from './Icon.svelte';
  import BrandMark from './BrandMark.svelte';
  import type { NavigationView, NavigationGroup, NavigationOption } from '../navigation-types';

  let { brand = 'Corridora', groups, active, views = [], showNavigationViews = false,
    section = '', page = '', libraryCategory = '', telemetry = [], experience = [],
    onNavigate, hrefFor, onLibrarySelect, persistState = true, navigationView = $bindable<NavigationView>('') }:
    { brand?: string; groups?: NavigationGroup[]; active?: string; views?: NavigationOption[]; showNavigationViews?: boolean;
      section?: string; page?: string; libraryCategory?: string; telemetry?: string[]; experience?: string[];
      onNavigate: (page: string, section: string) => void; onLibrarySelect?: (category: string) => void;
      hrefFor?: (item: string, group: string) => string | undefined;
      persistState?: boolean; navigationView?: NavigationView } = $props();
  const uid = $props.id();
  const storageKey = 'corridora.sidebar.collapsed.v13';
  let collapsed = $state(false);
  let closedGroups = $state<string[]>([]);
  let flyoutTitle = $state<string | null>(null);
  let flyoutAnchor = $state<HTMLButtonElement>();
  let flyoutPanel = $state<HTMLDivElement>();
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const selected = $derived(active ?? `${section}/${page}`);
  const workspaceMenu = $derived((!groups || showNavigationViews) && !onLibrarySelect && telemetry.length === 0 && experience.length === 0);
  const navigationViewGroup = $derived<NavigationGroup>({
    title: 'Navigation view',
    icon: 'layers',
    items: views.map(view => view.label),
  });
  const navigationGroups = $derived<NavigationGroup[]>(workspaceMenu ? [...(collapsed && views.length > 1 ? [navigationViewGroup] : []), ...(groups ?? [])] : (groups ?? [
    { title: 'Primary', icon: 'activity', items: telemetry },
    { title: 'Secondary', icon: 'box', items: experience },
  ]));
  const flyoutGroup = $derived(navigationGroups.find(group => group.title === flyoutTitle));
  const categories = [
    { label: 'Components', icon: 'layers' }, { label: 'Telemetry Components', icon: 'terminal' },
    { label: 'Experience Components', icon: 'link' }, { label: 'Investigation Components', icon: 'eye' },
    { label: 'Design System', icon: 'settings' },
  ];
  function applyCollapsed(value: boolean) {
    closeFlyout();
    collapsed = value;
    if (!persistState) return;
    document.documentElement.dataset.sidebarCollapsed = String(value);
  }
  function setCollapsed(value: boolean) {
    applyCollapsed(value);
    if (!persistState) return;
    try { localStorage.setItem(storageKey, String(value)); } catch { /* The toggle works without storage. */ }
  }
  onMount(() => {
    if (!persistState) return;
    applyCollapsed(document.documentElement.dataset.sidebarCollapsed === 'true');
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) applyCollapsed(event.newValue === 'true');
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  });
  function toggleGroup(group: string) {
    if (collapsed) {
      setCollapsed(false);
      closedGroups = closedGroups.filter(title => title !== group);
    } else if (closedGroups.includes(group)) closedGroups = closedGroups.filter(title => title !== group);
    else closedGroups = [...closedGroups, group];
  }
  function cancelClose() {
    if (closeTimer !== undefined) clearTimeout(closeTimer);
    closeTimer = undefined;
  }
  function closeFlyout(returnFocus = false) {
    cancelClose();
    if (returnFocus) flyoutAnchor?.focus();
    flyoutTitle = null;
    flyoutAnchor = undefined;
  }
  function scheduleClose() {
    cancelClose();
    closeTimer = setTimeout(() => {
      // A pointer leaving should not dismiss a submenu being used by keyboard.
      if (!flyoutPanel?.contains(document.activeElement)) closeFlyout();
    }, 180);
  }
  function showFlyout(title: string, anchor: HTMLButtonElement) {
    if (!collapsed || !window.matchMedia('(min-width: 701px)').matches) return;
    cancelClose();
    flyoutTitle = title;
    flyoutAnchor = anchor;
  }
  function blurFlyout(event: FocusEvent) {
    if (event.relatedTarget instanceof Node &&
      (flyoutPanel?.contains(event.relatedTarget) || flyoutAnchor?.contains(event.relatedTarget))) return;
    cancelClose();
    closeTimer = setTimeout(() => closeFlyout(), 180);
  }
  function escapeFlyout(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !flyoutTitle) return;
    event.preventDefault();
    event.stopPropagation();
    closeFlyout(true);
  }
  function enterFlyout(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' || !flyoutTitle || !flyoutPanel) return;
    event.preventDefault();
    const page = flyoutPanel.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]')
      ?? flyoutPanel.querySelector<HTMLElement>('a[href], button');
    page?.focus();
  }
  function outsideFlyout(event: PointerEvent) {
    if (event.target instanceof Node && !flyoutPanel?.contains(event.target) && !flyoutAnchor?.contains(event.target)) closeFlyout();
  }
  function scrollFlyout(event: Event) {
    if (event.target instanceof Node && flyoutPanel?.contains(event.target)) return;
    closeFlyout();
  }
  function selectPage(event: MouseEvent, item: string, group: string, href?: string) {
    if (event.defaultPrevented) return;
    if (href) {
      // Leave new-tab/window gestures and the link context menu to the browser.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
    }
    navigate(item, group);
  }
  function navigate(item: string, group: string) {
    if (!isViewGroup(group) && activity?.busy) return;
    closeFlyout(true);
    if (isViewGroup(group)) {
      const view = views.find(view => view.label === item);
      if (view) navigationView = view.value;
      return;
    }
    onNavigate(item, group);
  }
  function isViewGroup(group: string): boolean {
    return workspaceMenu && group === navigationViewGroup.title;
  }
  function isSelected(item: string, group: string): boolean {
    return isViewGroup(group)
      ? views.some(view => view.value === navigationView && view.label === item)
      : selected === `${group}/${item}`;
  }
  $effect(() => {
    if (!collapsed || !flyoutGroup) closeFlyout();
  });
  $effect(() => {
    if (!collapsed || !flyoutGroup || !flyoutPanel || !flyoutAnchor) return;
    const panel = flyoutPanel;
    const anchor = flyoutAnchor;
    let current = true;
    void tick().then(() => {
      if (!current || !panel.isConnected || !anchor.isConnected) return;
      // The top layer keeps the submenu clear of the scrolling icon rail.
      panel.showPopover?.();
      const target = anchor.getBoundingClientRect();
      panel.style.maxHeight = `${Math.max(0, window.innerHeight - 16)}px`;
      const bounds = panel.getBoundingClientRect();
      const left = target.right + 8 + bounds.width <= window.innerWidth - 8
        ? target.right + 8 : target.left - bounds.width - 8;
      panel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - bounds.width - 8))}px`;
      panel.style.top = `${Math.max(8, Math.min(target.top, window.innerHeight - bounds.height - 8))}px`;
    });
    window.addEventListener('scroll', scrollFlyout, true);
    return () => {
      current = false;
      window.removeEventListener('scroll', scrollFlyout, true);
      if (panel.matches(':popover-open')) panel.hidePopover?.();
    };
  });
  onDestroy(cancelClose);
</script>

<svelte:window onpointerdown={outsideFlyout} onkeydown={escapeFlyout} onresize={() => closeFlyout()}/>
<aside class="sidebar dashboard-sidebar" class:collapsed aria-label="Application sidebar">
  <div class="sidebar-heading">
    <div class="brand sidebar-brand">
      {#if brand === 'Corridora'}
        <Wordmark class="corridora-logo" label={brand} />
        <span class="corridora-mark"><BrandMark size="var(--space-6)" label={brand} /></span>
      {:else}
        <strong class="brand-name">{brand}</strong>
        <span class="brand-mark" role="img" aria-label={brand}>{brand.slice(0, 1)}</span>
      {/if}
    </div>
    <button type="button" class="sidebar-toggle" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
      title={collapsed ? 'Expand menu' : 'Collapse menu'} aria-expanded={!collapsed} aria-controls={`${uid}-navigation`}
      onclick={() => setCollapsed(!collapsed)}><Icon name={collapsed ? 'panel-expand' : 'panel-collapse'} size={16} theme="dark"/></button>
  </div>
  {#if workspaceMenu && !collapsed && views.length > 1}
    <div class="navigation-view">
      <select aria-label="Navigation view" bind:value={navigationView}>
        {#each views as view}<option value={view.value}>{view.label}</option>{/each}
      </select>
    </div>
  {/if}
  <nav class="sidebar-navigation" id={`${uid}-navigation`} aria-label="Primary navigation">
    {#if onLibrarySelect}
      <div class="nav-label">COMPONENT LIBRARY</div>
      {#each categories as item}
        <button type="button" class:active={section === 'Library' && libraryCategory === item.label}
          aria-current={section === 'Library' && libraryCategory === item.label ? 'page' : undefined}
          aria-label={item.label} title={item.label} onclick={() => onLibrarySelect?.(item.label)}>
          <Icon name={item.icon}/><span class="nav-text">{item.label}</span>
        </button>
      {/each}
      <div class="sidebar-divider"></div><div class="nav-label">EXAMPLE SCREENS</div>
    {/if}
    {#each navigationGroups as group, index}
      {@const open = !closedGroups.includes(group.title)}
      {#if collapsed && isViewGroup(group.title)}
        <button type="button" class="nav-group navigation-view-trigger" aria-label="Navigation view"
          aria-expanded={flyoutTitle === group.title} aria-controls={`${uid}-flyout`}
          onpointerenter={event => { if (event.pointerType !== 'touch') showFlyout(group.title, event.currentTarget); }}
          onpointerleave={scheduleClose}
          onfocus={event => showFlyout(group.title, event.currentTarget)}
          onblur={blurFlyout} onkeydown={enterFlyout}
          onclick={event => showFlyout(group.title, event.currentTarget)}>
          <Icon name={group.icon ?? 'layers'}/><span class="nav-text">{group.title}</span><Icon name="chevron" size={13}/>
        </button>
      {:else}
      <button type="button" class="nav-group" class:active={collapsed && group.items.some(item => isSelected(item, group.title))}
        aria-label={group.title} title={group.title} aria-expanded={collapsed ? flyoutTitle === group.title : open}
        aria-controls={collapsed ? `${uid}-flyout` : `${uid}-group-${index}`}
        onpointerenter={event => { if (event.pointerType !== 'touch') showFlyout(group.title, event.currentTarget); }}
        onpointerleave={scheduleClose}
        onfocus={event => showFlyout(group.title, event.currentTarget)}
        onblur={blurFlyout} onkeydown={enterFlyout}
        onclick={() => toggleGroup(group.title)}><Icon name={group.icon ?? 'layers'}/><span class="nav-text">{group.title}</span><Icon name={!collapsed && open ? 'down' : 'chevron'} size={13}/></button>
      <div class="nav-children" id={`${uid}-group-${index}`} role="group" aria-label={group.title} hidden={collapsed || !open}>
        {#each group.items as item}
          {@const href = hrefFor?.(item, group.title)}
          <svelte:element this={href ? 'a' : 'button'} {href} type={href ? undefined : 'button'} role={href ? 'link' : 'button'} class="nav-page" class:active={isSelected(item, group.title)}
            data-backend-control disabled={!href && !!activity?.busy ? true : undefined}
            aria-disabled={href && activity?.busy ? true : undefined}
            aria-label={item} title={activity?.busy ? WAIT_FOR_DATA : `${group.title}: ${item}`}
            aria-current={isSelected(item, group.title) ? 'page' : undefined} onclick={(event: MouseEvent) => selectPage(event, item, group.title, href)}>
            <Icon name={group.itemIcons?.[item] ?? 'file'}/><span class="nav-text">{item}</span>
          </svelte:element>
        {/each}
      </div>
      {/if}
    {/each}
    {#if !groups && !workspaceMenu}
      <button type="button" data-backend-control disabled={!!activity?.busy} class:active={selected==='Investigation/Threads'} aria-current={selected==='Investigation/Threads'?'page':undefined} aria-label="Threads" title={activity?.busy ? WAIT_FOR_DATA : 'Threads'} onclick={()=>navigate('Threads','Investigation')}><Icon name="correlation"/><span class="nav-text">Threads</span></button>
    {/if}
    <div class="sidebar-flyout" id={`${uid}-flyout`} role="group" aria-label={flyoutGroup?.title ?? 'Submenu'}
      popover="manual" hidden={!flyoutGroup} bind:this={flyoutPanel}
      onpointerenter={cancelClose} onpointerleave={scheduleClose}
      onfocusin={cancelClose} onfocusout={blurFlyout}>
      {#if flyoutGroup}
        <div class="flyout-heading"><Icon name={flyoutGroup.icon ?? 'layers'}/><strong>{flyoutGroup.title}</strong></div>
        {#each flyoutGroup.items as item}
          {@const viewGroup = isViewGroup(flyoutGroup.title)}
          {@const href = viewGroup ? undefined : hrefFor?.(item, flyoutGroup.title)}
          <svelte:element this={href ? 'a' : 'button'} {href} type={href ? undefined : 'button'} role={href ? 'link' : 'button'} class="flyout-page" class:active={isSelected(item, flyoutGroup.title)}
            data-backend-control={!viewGroup ? true : undefined} disabled={!href && !viewGroup && !!activity?.busy ? true : undefined}
            aria-disabled={href && activity?.busy ? true : undefined}
            title={!viewGroup && activity?.busy ? WAIT_FOR_DATA : undefined}
            aria-pressed={viewGroup ? isSelected(item, flyoutGroup.title) : undefined}
            aria-current={!viewGroup && isSelected(item, flyoutGroup.title) ? 'page' : undefined}
            onclick={(event: MouseEvent) => selectPage(event, item, flyoutGroup.title, href)}>
            <Icon name={flyoutGroup.itemIcons?.[item] ?? 'file'}/><span>{item}</span>
          </svelte:element>
        {/each}
      {/if}
    </div>
  </nav>
  {#if !groups && !workspaceMenu}
    <div class="sidebar-bottom"><span class="dot"></span><div>Component Library<small>SvelteKit + TypeScript</small></div></div>
  {/if}
</aside>
<style>
  .dashboard-sidebar {
    box-sizing: border-box;
    min-width: 0;
    gap: var(--sidebar-gap);
    padding: var(--sidebar-padding);
    border-right: var(--control-border-width) solid var(--sidebar-border);
    --icon-light-color: currentColor;
    --icon-dark-color: currentColor;
  }

  /* Area switcher, styled as the brand pack's workspace select. */
  .navigation-view {
    flex-shrink: 0;
    margin: 0;
  }
  .navigation-view select {
    box-sizing: border-box;
    width: 100%;
    height: var(--control-height-sm);
    min-height: var(--control-height-sm);
    padding: 0 var(--space-8) 0 var(--input-padding-inline-sm);
    border: 1px solid var(--line-strong);
    border-radius: var(--control-radius);
    background-color: var(--surface);
    color: var(--ink);
    font-size: var(--font-size-ui);
    box-shadow: var(--shadow-xs);
  }

  .sidebar-heading {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .dashboard-sidebar .sidebar-brand {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    min-width: 0;
    width: auto;
    padding: 0;
  }

  :global(.wordmark.corridora-logo) {
    display: block;
    width: auto;
    max-width: 100%;
    height: var(--sidebar-logo-height);
    padding: var(--space-1) var(--space-2);
    box-sizing: content-box;
  }

  .corridora-mark {
    display: none;
  }

  .brand-name {
    font-size: var(--font-size-lead);
  }

  .brand-mark {
    display: none;
  }

  .dashboard-sidebar .sidebar-toggle {
    flex-shrink: 0;
    justify-content: center;
    width: var(--control-height-sm);
    height: var(--control-height-sm);
    padding: 0;
    margin: 0;
    background: transparent;
    color: var(--sidebar-icon);
  }
  .dashboard-sidebar .sidebar-toggle:hover {
    color: var(--sidebar-link-hover);
  }

  .sidebar-navigation {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    padding: 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--sidebar-border) transparent;
  }

  .sidebar-flyout {
    --sidebar-link: var(--ink);
    --sidebar-link-hover: var(--ink);
    --sidebar-icon: var(--muted);
    --sidebar-hover: var(--menu-hover-bg);
  }
  .sidebar-navigation > :is(button, a) {
    flex-shrink: 0;
  }

  .dashboard-sidebar .sidebar-navigation :is(button, a) {
    box-sizing: border-box;
    height: var(--sidebar-item-height, 36px);
    min-height: var(--sidebar-item-height, 36px);
    padding-block: 0;
    flex-shrink: 0;
  }

  .dashboard-sidebar .nav-children {
    row-gap: 2px;
  }

  .sidebar-navigation > .nav-children {
    flex-shrink: 0;
  }

  .nav-children .nav-page {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .nav-page :global(svg) {
    flex-shrink: 0;
  }

  .sidebar-flyout {
    position: fixed;
    inset: auto;
    z-index: 1000;
    width: 244px;
    max-width: calc(100vw - 16px);
    margin: 0;
    padding: 4px 0px 4px 2px;
    overflow: auto;
    overscroll-behavior-y: contain;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow);
  }

  .sidebar-flyout[hidden] {
    display: none;
  }

  .flyout-heading {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px 12px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 6px;
    font-size: var(--font-size-ui);
  }

  .dashboard-sidebar .sidebar-flyout .flyout-page {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 0 10px;
    text-align: left;
    color: var(--ink);
    font-size: var(--font-size-ui);
  }

  .flyout-page :global(svg) {
    flex-shrink: 0;
  }

  .dashboard-sidebar .sidebar-flyout .flyout-page:hover,
  .dashboard-sidebar .sidebar-flyout .flyout-page:focus-visible {
    background: var(--sidebar-hover);
    color: var(--ink);
  }

  .dashboard-sidebar .sidebar-flyout .flyout-page.active {
    background: var(--sidebar-selected-background);
    color: var(--sidebar-selected-ink);
    box-shadow: var(--sidebar-selected-shadow);
  }

  .nav-text {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .nav-children[hidden] {
    display: none;
  }

  .dashboard-sidebar :is(button, a):focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: -2px;
  }

  @media (min-width: 701px) {
    .dashboard-sidebar.collapsed {
      width: 55px;
      padding: var(--space-3) var(--space-1);
    }

    .dashboard-sidebar.collapsed .sidebar-heading {
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      margin: 0px;
    }

    .dashboard-sidebar.collapsed .corridora-mark {
      width: var(--space-6);
      height: var(--space-6);
    }

    .dashboard-sidebar.collapsed .sidebar-heading button {
      margin: 0;
    }

    .dashboard-sidebar.collapsed .sidebar-brand {
      flex: none;
      align-items: center;
    }

    .dashboard-sidebar.collapsed :global(.corridora-logo),
    .dashboard-sidebar.collapsed .brand-name,
    .dashboard-sidebar.collapsed .nav-label,
    .dashboard-sidebar.collapsed .nav-text,
    .dashboard-sidebar.collapsed .sidebar-bottom {
      display: none;
    }

    .dashboard-sidebar.collapsed .corridora-mark {
      display: block;
    }

    .dashboard-sidebar.collapsed .brand-mark {
      display: block;
    }

    .dashboard-sidebar.collapsed .sidebar-navigation > :is(button, a) {
      justify-content: center;
      padding-inline: 9px;
    }

    .dashboard-sidebar.collapsed .nav-group {
      display: flex;
    }
    .dashboard-sidebar.collapsed .nav-group :global(svg:last-child) {
      display: none;
    }

    .dashboard-sidebar.collapsed .nav-children {
      display: none;
    }

    .dashboard-sidebar.collapsed .sidebar-navigation {
      overflow-x: hidden;
    }

    .dashboard-sidebar.collapsed .sidebar-divider {
      margin: 12px 4px;
    }
  }

  @media (max-width: 700px) {
    .dashboard-sidebar {
      display: flex;
      flex-direction: column;
    }

    .sidebar-heading {
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 0 0 4px;
    }

    .dashboard-sidebar .sidebar-brand {
      flex: 0 1 180px;
    }

    .sidebar-navigation {
      flex: none;
      flex-direction: row;
      flex-wrap: wrap;
      overflow: visible;
    }

    .sidebar-navigation > .nav-group {
      width: 100%;
    }

    .nav-children .nav-page {
      gap: 8px;
    }

    .dashboard-sidebar.collapsed .sidebar-navigation {
      display: none;
    }
  }
</style>
