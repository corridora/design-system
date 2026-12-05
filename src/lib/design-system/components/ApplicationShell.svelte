<script lang="ts">
  import type { ComponentProps, Snippet } from 'svelte';
  import Sidebar from './Sidebar.svelte';
  import type AccountMenu from './AccountMenu.svelte';
  import type { NavigationView, NavigationGroup, NavigationOption } from '../navigation-types';
  import { provideShell } from '../shell-context';

  let {
    brand = 'Corridora',
    groups,
    views = [],
    showNavigationViews = false,
    navigationView = $bindable<NavigationView>(''),
    active,
    onNavigate,
    hrefFor,
    persistState = true,
    contained = false,
    account,
    children,
  }: {
    brand?: string;
    subtitle?: string;
    groups?: NavigationGroup[];
    views?: NavigationOption[];
    showNavigationViews?: boolean;
    navigationView?: NavigationView;
    active: string;
    onNavigate: (item: string, group: string) => void;
    hrefFor?: (item: string, group: string) => string | undefined;
    persistState?: boolean;
    /** Fit the content to the viewport for workspaces with their own scrolling. */
    contained?: boolean;
    /** Signed-in account shown at the top right of the page header. */
    account?: ComponentProps<typeof AccountMenu>['account'];
    children: Snippet;
  } = $props();
  let expanded = $state(false);
  let headerHeight = $state<number>();
  provideShell({
    get navigationView() { return navigationView; },
    get expanded() { return expanded; },
    get account() { return account; },
    get persistState() { return persistState; },
    toggle() { expanded = !expanded; },
    setHeaderHeight(height) { headerHeight = height; },
  });
</script>

<div class="cx-shell" class:contained style:--topbar-offset={headerHeight ? `${headerHeight}px` : undefined}>
  <div class="shell-navigation" class:mobile-open={expanded}>
    <Sidebar {hrefFor} {brand} {groups} {views} {showNavigationViews} {active} onNavigate={(item, group) => { expanded = false; onNavigate(item, group); }} {persistState} bind:navigationView/>
  </div>
  <section>{@render children()}</section>
</div>

<style>
  .cx-shell {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    min-height: 100vh;
  }
  .cx-shell > section {
    min-width: 0;
    padding: var(--space-6);
  }
  .cx-shell.contained > section {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    min-height: 0;
    box-sizing: border-box;
  }
  .cx-shell.contained > section > :global(*) {
    flex-shrink: 0;
  }
  @media (min-width: 701px) {
    .shell-navigation {
      position: sticky;
      top: 0;
      height: 100dvh;
    }
    .shell-navigation > :global(.dashboard-sidebar) {
      position: static;
      height: 100%;
      overflow: hidden;
    }
  }
  @media (max-width: 700px) {
    .cx-shell {
      grid-template-columns: minmax(0, 1fr);
    }
    .shell-navigation {
      display: none;
    }
    .shell-navigation.mobile-open {
      display: block;
      position: fixed;
      z-index: 50;
      left: 0;
      top: var(--topbar-offset, var(--topbar-height));
      width: 245px;
      max-height: calc(100dvh - var(--topbar-offset, var(--topbar-height)));
      overflow: auto;
      overscroll-behavior-y: contain;
    }
  }
</style>
