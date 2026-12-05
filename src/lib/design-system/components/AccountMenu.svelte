<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import Icon from './Icon.svelte';
  import LogoutForm from './LogoutForm.svelte';
  import ThemeSwitcher from './ThemeSwitcher.svelte';
  import Tooltip from './Tooltip.svelte';

  let { account, persistState = true }: {
    account: {
      name?: string | null; email?: string | null; detail?: string | null; avatarUrl?: string | null;
      organizationName?: string | null; organizationId?: string | null;
      organizations?: { id: string; name: string }[];
      organizationAction?: string; organizationReturnTo?: string;
      profileHref?: string; apiKeysHref?: string; logoutAction?: string;
      onLogout?: ComponentProps<typeof LogoutForm>['onSubmit']; onLoggedOut?: () => void;
    };
    persistState?: boolean;
  } = $props();
  const accountName = $derived(account.name?.trim() || account.email?.trim() || 'Profile');
  const organizationName = $derived(account.organizationName ?? account.detail ?? '');
  const accountDetails = $derived([account.name?.trim() || accountName, account.email?.trim(), organizationName].filter(Boolean).join('\n'));
  const truncate = (value: string) => Array.from(value).length > 30 ? `${Array.from(value).slice(0, 30).join('')}…` : value;
  let failedAvatar = $state('');
  const avatarUrl = $derived(account.avatarUrl);
  const accountInitials = $derived(accountName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?');
  let accountMenu = $state<HTMLDetailsElement>();
  let accountSummary = $state<HTMLElement>();
  let accountOpen = $state(false);
  let tooltipOpen = $state(false);
  const instanceId = $props.id();
  const tooltipId = `${instanceId}-profile-tooltip`;

  function outsideAccount(event: PointerEvent) {
    if (accountMenu?.open && event.target instanceof Node && !accountMenu.contains(event.target)) accountMenu.open = false;
  }
  function escapeAccount(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !accountMenu?.open) return;
    event.preventDefault();
    accountMenu.open = false;
    accountSummary?.focus();
  }
</script>

<svelte:window onpointerdown={outsideAccount} onkeydown={escapeAccount}/>
<details class="account-menu" bind:this={accountMenu} bind:open={accountOpen}>
  <summary class="account-summary" data-custom-marker bind:this={accountSummary} aria-label={`Account: ${accountDetails}`} aria-describedby={tooltipId}
    onpointerenter={() => tooltipOpen = true} onpointerleave={() => tooltipOpen = false}
    onfocus={() => tooltipOpen = true} onblur={() => tooltipOpen = false} onclick={() => tooltipOpen = false}>
    {#if avatarUrl && failedAvatar !== avatarUrl}<img class="account-avatar" src={avatarUrl} alt="" width="32" height="32" referrerpolicy="no-referrer" onerror={() => failedAvatar = avatarUrl}/>
    {:else}<span class="account-avatar" aria-hidden="true">{accountInitials}</span>{/if}
    <span class="account-text"><b>{truncate(accountName)}</b>{#if organizationName}<span class="account-organization">{truncate(organizationName)}</span>{/if}</span>
    <Icon name="down" size={13}/>
  </summary>
  <div class="account-panel" role="group" aria-label="Account">
    {#if account.profileHref}<a class="account-link" href={account.profileHref} onclick={() => { if (accountMenu) accountMenu.open = false; }}><Icon name="user"/>Profile</a>{/if}
    {#if account.organizationAction}<form class="account-organization-form" method="POST" action={account.organizationAction}>
      <input type="hidden" name="redirect" value={account.organizationReturnTo ?? account.profileHref ?? ''}/>
      <label class="account-field"><span>Organization</span>
        <select name="tenant_id" aria-label="Organization" value={account.organizationId ?? ''} disabled={!account.organizations?.length}
          onchange={(event) => event.currentTarget.form?.requestSubmit()}>
          {#if !account.organizationId}<option value="" disabled>Select organization</option>{/if}
          {#each account.organizations ?? [] as organization (organization.id)}<option value={organization.id}>{organization.name}</option>{/each}
        </select>
      </label>
      <noscript><button type="submit">Switch organization</button></noscript>
    </form>{/if}
    <div class="account-theme"><span>Theme</span><ThemeSwitcher {persistState}/></div>
    {#if account.logoutAction || account.onLogout}<LogoutForm inline accountLabel={accountName} onSubmit={account.onLogout} onSuccess={account.onLoggedOut} action={account.logoutAction}/>{/if}
  </div>
</details>
<Tooltip id={tooltipId} content={accountDetails} anchorElement={accountSummary ?? null} bind:open={tooltipOpen} disabled={accountOpen}>
  {#snippet trigger()}{/snippet}
</Tooltip>

<style>
  .account-menu {
    position: relative;
    min-width: 0;
    max-width: min(100%, calc(100vw - var(--space-8) * 2));
  }
  .account-summary {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius);
    cursor: pointer;
    list-style: none;
    color: var(--ink);
    font-size: var(--font-size-ui);
  }
  .account-summary::-webkit-details-marker {
    display: none;
  }
  .account-summary:hover {
    background: var(--menu-hover-bg);
  }
  .account-summary:focus-visible,
  .account-link:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: -2px;
  }
  .account-summary > :global(svg) {
    flex-shrink: 0;
    margin-left: auto;
    color: var(--muted);
  }
  .account-avatar {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    box-sizing: border-box;
    width: var(--avatar-size);
    height: var(--avatar-size);
    border: 2px solid var(--surface);
    border-radius: var(--radius-full);
    background: var(--avatar-bg);
    color: var(--avatar-ink);
    font-size: var(--font-size-nested);
    font-weight: 600;
    line-height: 1;
    object-fit: cover;
  }
  .account-text {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  .account-text b,
  .account-organization {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .account-text b {
    font-size: var(--font-size-ui);
    font-weight: 600;
  }
  .account-organization {
    font-size: var(--font-size-ui);
    color: var(--muted);
  }
  .account-panel {
    position: absolute;
    right: 0;
    top: calc(100% + var(--space-1));
    z-index: 100;
    display: grid;
    gap: var(--space-2);
    box-sizing: border-box;
    width: 250px;
    max-width: calc(100vw - var(--space-6));
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow);
  }
  .account-link {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--control-height-sm);
    padding: 0 var(--space-2);
    border-radius: var(--radius);
    color: var(--ink);
    font-size: var(--font-size-ui);
    text-decoration: none;
  }
  .account-link:hover {
    background: var(--menu-hover-bg);
  }
  .account-theme {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: 0 var(--space-2);
    font-size: var(--font-size-ui);
    color: var(--muted);
  }
  .account-field {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-width: 0;
    padding: 0 var(--space-2);
    font-size: var(--font-size-ui);
    color: var(--muted);
  }
  .account-field select {
    box-sizing: border-box;
    flex: 1;
    width: 0;
    min-width: 0;
    height: var(--control-height-sm);
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--line-strong);
    border-radius: var(--control-radius);
  }
  .account-theme :global(select) {
    width: auto;
    height: var(--control-height-sm);
  }
  .account-panel :global(.logout-inline .form-actions .save) {
    width: 100%;
    height: var(--control-height-sm);
    min-height: var(--control-height-sm);
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
  }
  .account-panel :global(.logout-inline .form-actions .save:hover:not(:disabled)) {
    background: var(--button-hover-bg);
  }
  .account-panel :global(.logout-inline .form-actions),
  .account-panel :global(.logout-inline fieldset) {
    width: 100%;
  }
  @media (max-width: 700px) {
    .account-menu {
      max-width: 48vw;
    }
    .account-summary {
      padding-inline: var(--space-1);
    }
  }
</style>
