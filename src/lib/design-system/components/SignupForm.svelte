<script lang="ts">
  import ButtonGroup from './ButtonGroup.svelte';
  import Icon from './Icon.svelte';
  import MarketingTextLink from './MarketingTextLink.svelte';
  import TextField from './TextField.svelte';
  import type { MarketingLink } from '../marketing.js';
  type Field = { label: string; placeholder?: string; help?: string };
  type Success = { title: string; description: string; loginPrompt?: string; loginLink?: MarketingLink; docsLink?: MarketingLink };
  let {
    title,
    description = '',
    plan,
    organization,
    email,
    submitLabel,
    paymentNote = '',
    status = '',
    error = '',
    loginPrompt = '',
    loginLink,
    success,
    submitted = $bindable(false),
    onsubmit,
  }: {
    title: string; description?: string;
    /** Plan note above the form, e.g. the Preview badge, terms, and a pricing link. */
    plan?: { badge: string; title: string; description?: string; link?: MarketingLink };
    organization: Field; email: Field; submitLabel: string; paymentNote?: string;
    /** Polite status under the fields (e.g. signup unavailable). */
    status?: string;
    error?: string;
    loginPrompt?: string; loginLink?: MarketingLink;
    /** Confirmation shown in place of the form once submitted is true. */
    success?: Success;
    submitted?: boolean;
    /** Receives the trimmed field values. The page decides what submitting does. */
    onsubmit?: (values: { organization: string; email: string }) => void;
  } = $props();
  const id = $props.id();
  let organizationValue = $state('');
  let emailValue = $state('');
  function submit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    if (!form.reportValidity()) return;
    onsubmit?.({ organization: organizationValue.trim(), email: emailValue.trim() });
  }
</script>

<!-- Organization signup card: plan note, two fields, submit, terms, and an in-place confirmation. -->
<div class="signup-form">
  {#if plan}
    <div class="signup-form-plan">
      <span class="signup-form-badge">{plan.badge}</span>
      <p><strong>{plan.title}</strong> {plan.description}</p>
      {#if plan.link}<MarketingTextLink href={plan.link.href} label={plan.link.label} size="small" />{/if}
    </div>
  {/if}
  {#if submitted && success}
    <div class="signup-form-success" role="status">
      <span class="signup-form-mark" aria-hidden="true"><Icon name="check" size={20} /></span>
      <h2>{success.title}</h2>
      <p>{success.description}</p>
      {#if success.loginPrompt && success.loginLink}
        <p>{success.loginPrompt} <a href={success.loginLink.href}>{success.loginLink.label}</a></p>
      {/if}
      {#if success.docsLink}<MarketingTextLink href={success.docsLink.href} label={success.docsLink.label} />{/if}
    </div>
  {:else}
    <form aria-labelledby={`${id}-title`} onsubmit={submit}>
      <h2 id={`${id}-title`}>{title}</h2>
      {#if description}<p class="signup-form-intro">{description}</p>{/if}
      <TextField id={`${id}-organization`} name="organization_name" label={organization.label} placeholder={organization.placeholder}
        hint={organization.help} autocomplete="organization" minlength={2} maxlength={120} required bind:value={organizationValue} />
      <TextField id={`${id}-email`} name="email" type="email" label={email.label} placeholder={email.placeholder}
        hint={email.help} autocomplete="email" maxlength={254} required bind:value={emailValue} />
      {#if error}<p class="signup-form-error" role="alert">{error}</p>{:else if status}<p class="signup-form-status" role="status">{status}</p>{/if}
      <div class="signup-form-submit">
        <ButtonGroup label={title}><button type="submit" data-tone="primary">{submitLabel}<Icon name="arrow-right" size={16} /></button></ButtonGroup>
      </div>
      {#if paymentNote}<p class="signup-form-note">{paymentNote}</p>{/if}
    </form>
  {/if}
  {#if loginPrompt && loginLink}
    <p class="signup-form-login">{loginPrompt} <a href={loginLink.href}>{loginLink.label}</a></p>
  {/if}
</div>

<style>
  .signup-form {
    display: grid;
    gap: var(--space-6);
    width: 100%;
    max-width: var(--marketing-form-max-width);
    box-sizing: border-box;
    padding: var(--space-8);
    background: var(--surface);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-xl);
    color: var(--ink);
  }
  .signup-form-plan {
    display: grid;
    gap: var(--space-2);
    justify-items: start;
    padding: var(--space-4) var(--space-5);
    background: var(--surface-sunken);
    border-top: var(--marketing-plan-accent) solid var(--signal);
  }
  .signup-form-plan p { margin: 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  .signup-form-plan strong { color: var(--ink); }
  .signup-form-badge { color: var(--ink); font-family: var(--font-mono); font-size: var(--font-size-meta); line-height: var(--line-height-meta); }
  form, .signup-form-success { display: grid; gap: var(--space-4); }
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--font-size-page-title);
    line-height: var(--line-height-page-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .signup-form-intro, .signup-form-success p { margin: 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  .signup-form-status, .signup-form-error { margin: 0; font-size: var(--font-size-ui); line-height: var(--line-height-ui); }
  .signup-form-status { color: var(--muted); }
  .signup-form-error { color: var(--theme-danger); }
  .signup-form-submit :global(.button-group) {
    --button-group-height: var(--control-height-lg);
    --button-group-padding: 0 var(--button-padding-inline-lg);
    --button-group-font-size: var(--font-size-control-lg);
  }
  .signup-form-submit :global(.button-group > button) { flex: 1; justify-content: center; gap: var(--space-2); font-weight: var(--font-weight-label); }
  .signup-form-note, .signup-form-login { margin: 0; color: var(--muted); font-size: var(--font-size-ui); line-height: var(--line-height-ui); }
  .signup-form a { color: var(--link); }
  .signup-form-mark {
    display: inline-grid; place-items: center;
    width: var(--space-10); height: var(--space-10);
    border-radius: var(--radius-full);
    background: var(--signal); color: var(--signal-ink);
  }
  @media (max-width: 600px) { .signup-form { padding: var(--space-6); } }
</style>
