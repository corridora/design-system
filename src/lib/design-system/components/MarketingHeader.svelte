<script lang="ts">
  import type { Snippet } from 'svelte';
  import Wordmark from './Wordmark.svelte';
  import Icon from './Icon.svelte';
  import MarketingActions from './MarketingActions.svelte';
  import type { MarketingAction, MarketingLink, MarketingMenu } from '../marketing.js';
  let {
    brandName,
    homeHref = '/',
    homeLabel,
    tagline = '',
    brand,
    navigation,
    navigationLabel = 'Main navigation',
    actions = [],
    themeToggleLabel = '',
    end,
    menu,
    mobileMenuLabel = '',
    mobileNavigationLabel = '',
  }: {
    brandName: string; homeHref?: string; homeLabel: string; tagline?: string;
    navigation: MarketingLink[]; navigationLabel?: string; actions?: MarketingAction[];
    /** Accessible label for the light/dark toggle; the toggle is hidden when empty. */
    themeToggleLabel?: string;
    brand?: Snippet;
    end?: Snippet;
    /** Dropdown shown on the navigation item marked menu: true. */
    menu?: MarketingMenu;
    /** Accessible labels for the narrow-screen menu button and its navigation; the mobile menu renders when both are set. */
    mobileMenuLabel?: string; mobileNavigationLabel?: string;
  } = $props();
  let menuOpen = $state(false);
  let mobileOpen = $state(false);
  let menuEl: HTMLDetailsElement | undefined = $state();
  let mobileEl: HTMLDetailsElement | undefined = $state();
  // Close open menus on an outside click or Escape, as the site8 header does.
  function dismiss(event: Event) {
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return;
      for (const [el, open] of [[menuEl, menuOpen], [mobileEl, mobileOpen]] as const) if (open) el?.querySelector('summary')?.focus();
      menuOpen = mobileOpen = false;
      return;
    }
    if (menuEl && !menuEl.contains(event.target as Node)) menuOpen = false;
    if (mobileEl && !mobileEl.contains(event.target as Node)) mobileOpen = false;
  }
  // Same storage key and theme names as ThemeSwitcher, so the choice carries into the app.
  const storageKey = 'corridora.theme.v13';
  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'classic' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem(storageKey, next); } catch { /* Storage is optional. */ }
  }
  // The header sits flush at the top and gains its hairline and a soft shadow once the page scrolls.
  let scrollY = $state(0);
  // Apply the saved theme on load, as the app shell's ThemeSwitcher does, so marketing pages match the app.
  $effect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* Storage is optional. */ }
    if (saved) document.documentElement.dataset.theme = saved;
  });
</script>

<svelte:document onclick={dismiss} onkeydown={dismiss} />
<svelte:window bind:scrollY />

<header class="marketing-header" data-scrolled={scrollY > 4 || undefined}>
  <div class="marketing-header-inner">
    <a class="marketing-brand" class:custom-brand={!!brand} href={homeHref} aria-label={homeLabel}>
      {#if brand}{@render brand()}{:else}<Wordmark label={brandName} draw />{/if}
      {#if tagline}<span>{tagline}</span>{/if}
    </a>
    {#if navigation.length}<nav aria-label={navigationLabel}>
      {#each navigation as link (link.href)}
        {#if link.menu && menu}
          <details class="marketing-menu" bind:this={menuEl} bind:open={menuOpen}>
            <summary data-custom-marker class:current={link.current} aria-current={link.current ? 'page' : undefined}>{link.label}<Icon name="down" size={14} /></summary>
            <div class="marketing-dropdown">
              <a class="marketing-dropdown-overview" href={menu.overview.href}>
                <strong>{menu.title}</strong><span>{menu.overview.label}<Icon name="arrow-right" size={14} /></span>
              </a>
              {#each menu.items as item (item.href)}
                <a href={item.href} aria-current={item.current ? 'page' : undefined}>
                  <Icon name={item.icon ?? 'box'} size={18} />
                  <span><strong>{item.label}</strong>{#if item.description}<small>{item.description}</small>{/if}</span>
                </a>
              {/each}
            </div>
          </details>
        {:else}
          <a href={link.href} aria-current={link.current ? 'page' : undefined}>{link.label}{#if link.menu}<Icon name="down" size={14} />{/if}</a>
        {/if}
      {/each}
    </nav>{/if}
    <div class="marketing-header-end">
      {#if themeToggleLabel}
        <button class="marketing-theme" type="button" aria-label={themeToggleLabel} onclick={toggleTheme}><span class="theme-to-dark"><Icon name="moon" size={16} /></span><span class="theme-to-light"><Icon name="sun" size={16} /></span></button>
      {/if}
      {#if actions.length}<MarketingActions {actions} size="small" align="end" label="Get started" />{/if}
      {@render end?.()}
    </div>
    {#if mobileMenuLabel && mobileNavigationLabel}
      <details class="marketing-mobile" bind:this={mobileEl} bind:open={mobileOpen}>
        <summary data-custom-marker aria-label={mobileMenuLabel}><Icon name={mobileOpen ? 'close' : 'menu'} size={18} /></summary>
        <nav class="marketing-mobile-nav" aria-label={mobileNavigationLabel}>
          {#each navigation as link (link.href)}
            <a href={link.href} aria-current={link.current ? 'page' : undefined}>{link.label}</a>
            {#if link.menu && menu}
              {#each menu.items as item (item.href)}<a class="nested" href={item.href} aria-current={item.current ? 'page' : undefined}>{item.label}</a>{/each}
            {/if}
          {/each}
          {#if actions.length}<MarketingActions actions={[...actions].reverse()} size="small" label="Get started" />{/if}
        </nav>
      </details>
    {/if}
  </div>
</header>

<style>
  .marketing-header {
    position: sticky;
    top: 0;
    z-index: 10;
    background: var(--marketing-header-bg);
    backdrop-filter: saturate(140%) blur(12px);
    border-bottom: var(--marketing-chrome-border-width) solid var(--marketing-chrome-accent);
    transition: border-color var(--duration) var(--ease), box-shadow var(--duration) var(--ease);
  }
  .marketing-header[data-scrolled] { box-shadow: var(--shadow-sm); }
  @media (prefers-reduced-motion: reduce) { .marketing-header { transition: none; } }
  .marketing-header-inner {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter)));
    min-height: var(--marketing-header-height);
    margin: 0 auto;
  }
  .marketing-brand {
    --ink: var(--marketing-chrome-ink);
    --muted: var(--marketing-chrome-muted);
    --wordmark-ink: var(--marketing-chrome-ink);
    display: grid;
    gap: var(--space-2);
    color: var(--muted);
    text-decoration: none;
    font-size: var(--font-size-meta);
    line-height: 1;
    white-space: nowrap;
  }
  .marketing-brand:not(.custom-brand) :global(.wordmark) {
    width: var(--marketing-logo-width);
    height: auto;
    display: block;
  }
  nav:not(.marketing-mobile-nav) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-6);
  }
  nav a {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--marketing-chrome-muted);
    font-size: var(--font-size-control);
    text-decoration: none;
  }
  nav a:hover {
    background: color-mix(in srgb, var(--site-yellow) 18%, var(--marketing-chrome-bg));
    color: var(--marketing-chrome-ink);
  }
  nav a[aria-current='page'] { color: var(--marketing-chrome-ink); font-weight: var(--font-weight-label); }
  /* Product dropdown (site8 .product-menu). Class-scoped to beat the app's global details > summary styles. */
  .marketing-menu { position: relative; }
  .marketing-menu > summary {
    display: inline-flex; align-items: center; gap: var(--space-1);
    padding: 0; border: 0; background: transparent; list-style: none; cursor: pointer;
    color: var(--marketing-chrome-muted); font-family: inherit; font-size: var(--font-size-control); font-weight: var(--font-weight-normal); line-height: inherit;
  }
  .marketing-menu > summary::-webkit-details-marker { display: none; }
  .marketing-menu > summary:hover, .marketing-menu[open] > summary { color: var(--marketing-chrome-ink); }
  .marketing-menu > summary:hover, .marketing-mobile > summary:hover { background: var(--menu-hover-bg); }
  .marketing-menu > summary.current { color: var(--marketing-chrome-ink); font-weight: var(--font-weight-label); }
  .marketing-menu > summary:focus-visible, .marketing-mobile > summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .marketing-menu[open] > summary :global(svg) { transform: rotate(180deg); }
  .marketing-dropdown {
    position: absolute; top: calc(100% + var(--space-4)); left: calc(-1 * var(--space-4)); z-index: 20;
    display: grid; gap: var(--space-1);
    width: calc(var(--space-10) * 9); padding: var(--space-2);
    background: var(--surface); border: var(--control-border-width) solid var(--line); border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
  }
  .marketing-dropdown a {
    display: grid; grid-template-columns: var(--space-6) minmax(0, 1fr); gap: var(--space-3); align-items: start;
    padding: var(--space-3); border-radius: var(--radius-lg); color: var(--ink);
  }
  .marketing-dropdown a:hover { background: var(--menu-hover-bg); }
  .marketing-dropdown a :global(svg) { margin-top: calc(var(--space-1) / 2); color: var(--link); }
  .marketing-dropdown strong { display: block; font-size: var(--font-size-control); font-weight: 600; }
  .marketing-dropdown small { display: block; margin-top: calc(var(--space-1) / 2); color: var(--muted); font-size: var(--font-size-ui); line-height: var(--line-height-small); }
  a.marketing-dropdown-overview { display: grid; grid-template-columns: 1fr; gap: var(--space-1); background: var(--surface-sunken); }
  .marketing-dropdown-overview span { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--link); font-size: var(--font-size-ui); }
  .marketing-dropdown-overview span :global(svg) { margin-top: 0; }
  /* Narrow-screen menu (site8 .mobile-nav). */
  .marketing-mobile { display: none; position: relative; }
  .marketing-mobile > summary {
    display: inline-grid; place-items: center;
    width: var(--control-height-sm); height: var(--control-height-sm); padding: 0;
    border: var(--control-border-width) solid var(--line); border-radius: var(--control-radius);
    background: var(--surface); color: var(--ink); list-style: none; cursor: pointer;
  }
  .marketing-mobile > summary::-webkit-details-marker { display: none; }
  .marketing-mobile-nav {
    position: absolute; top: calc(100% + var(--space-2)); right: 0; z-index: 20;
    display: grid; gap: var(--space-1);
    width: calc(var(--space-10) * 7); padding: var(--space-3);
    background: var(--surface); border: var(--control-border-width) solid var(--line); border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
  }
  .marketing-mobile-nav a { padding: var(--space-2); border-radius: var(--radius); color: var(--ink); }
  .marketing-mobile-nav a:hover, .marketing-dropdown a:hover { background: var(--menu-hover-bg); color: var(--ink); }
  .marketing-mobile-nav a[aria-current='page'] { color: var(--ink); }
  .marketing-mobile-nav a.nested { padding-left: var(--space-5); color: var(--muted); font-size: var(--font-size-ui); }
  .marketing-mobile-nav :global(.marketing-actions) { margin-top: var(--space-2); }
  a:focus-visible, .marketing-theme:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .marketing-header-end {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-inline-start: auto;
    min-width: 0;
  }
  .marketing-theme {
    display: inline-grid;
    place-items: center;
    width: var(--control-height-sm);
    height: var(--control-height-sm);
    padding: 0;
    border: 0;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--marketing-chrome-ink);
    cursor: pointer;
  }
  .marketing-theme:hover { background: var(--marketing-chrome-line); }
  .marketing-brand:focus-visible,
  nav:not(.marketing-mobile-nav) > a:focus-visible,
  .marketing-menu > summary:focus-visible,
  .marketing-theme:focus-visible { outline-color: var(--marketing-chrome-ink); }
  .marketing-header-end :global(.account-summary) {
    --focus: var(--marketing-chrome-ink);
    color: var(--marketing-chrome-ink);
  }
  .marketing-header-end :global(.account-summary:hover) { background: color-mix(in srgb, var(--site-yellow) 18%, var(--marketing-chrome-bg)); }
  .marketing-header-end :global(.account-summary > svg),
  .marketing-header-end :global(.account-organization) { color: var(--marketing-chrome-muted); }
  /* Show the theme the toggle switches to: moon in light, sun in dark. */
  .theme-to-light, :global([data-theme='dark']) .theme-to-dark { display: none; }
  :global([data-theme='dark']) .theme-to-light { display: inline; }
  @media (max-width: 960px) {
    .marketing-header-inner { flex-wrap: wrap; gap: var(--space-3) var(--space-6); padding-block: var(--space-3); }
    .marketing-brand:not(.custom-brand) > span { display: none; }
    nav:not(.marketing-mobile-nav) { order: 3; width: 100%; }
  }
  @media (max-width: 720px) {
    .marketing-header-inner { flex-wrap: nowrap; }
    nav:not(.marketing-mobile-nav), .marketing-header-end :global(.marketing-actions) { display: none; }
    .marketing-mobile { display: block; }
  }
</style>
