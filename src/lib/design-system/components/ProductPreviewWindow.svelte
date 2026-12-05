<script lang="ts">
  import Icon from './Icon.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import type { Tone } from '../types.js';
  type Step = {
    title: string; description: string; tag?: string;
    /** Initials for a person, or agent: true for the agent avatar. Falls back to icon. */
    avatar?: string; agent?: boolean; icon?: string;
    progress?: number; progressLabel?: string; highlight?: boolean;
    /** The current entry, drawn on a sunken row. */
    open?: boolean;
  };
  let {
    breadcrumbLabel,
    breadcrumbTitle = '',
    eyebrow = '',
    title,
    badge = '',
    badgeTone = 'warning',
    scope = [],
    steps = [],
    noteTitle = '',
    noteDescription = '',
    people = [],
    footerLabel = '',
    caption = '',
  }: {
    breadcrumbLabel: string; breadcrumbTitle?: string; eyebrow?: string; title: string;
    badge?: string; badgeTone?: Tone; scope?: readonly string[]; steps?: readonly Step[];
    noteTitle?: string; noteDescription?: string; people?: readonly string[]; footerLabel?: string; caption?: string;
  } = $props();
</script>

<figure class="preview-window">
  <div class="preview-frame">
    <div class="preview-bar">
      <nav class="preview-crumbs" aria-label="Breadcrumb">
        <span>{breadcrumbLabel}</span>
        {#if breadcrumbTitle}<Icon name="chevron" size={12} /><span aria-current="page">{breadcrumbTitle}</span>{/if}
      </nav>
      {#if badge}<StatusBadge label={badge} tone={badgeTone} />{/if}
    </div>
    <div class="preview-content">
      <div class="preview-head">
        {#if eyebrow}<p class="preview-eyebrow">{eyebrow}</p>{/if}
        <h3>{title}</h3>
        {#if scope.length}
          <p class="preview-scope">
            {#each scope as item, index}{#if index > 0}<b>/</b>{/if}<span>{#if index === scope.length - 1 && scope.length > 1}<Icon name="clock" size={12} />{/if}{item}</span>{/each}
          </p>
        {/if}
      </div>
      {#if steps.length}
        <ol class="preview-steps">
          {#each steps as step}
            <li class:open={step.open}>
              {#if step.agent}
                <span class="preview-avatar agent"><Icon name="bot" size={14} /></span>
              {:else if step.avatar}
                <span class="preview-avatar">{step.avatar}</span>
              {:else}
                <span class="preview-avatar icon"><Icon name={step.icon ?? 'box'} size={14} /></span>
              {/if}
              <div>
                <b>{step.title}</b>
                <p>{step.description}</p>
                {#if step.progress !== undefined}
                  <div class="preview-meter">
                    <span class="preview-track" class:highlight={step.highlight}><i style:width={`${step.progress}%`}></i></span>
                    {#if step.progressLabel}<span>{step.progressLabel}</span>{/if}
                  </div>
                {/if}
              </div>
              {#if step.tag}<code>{step.tag}</code>{/if}
            </li>
          {/each}
        </ol>
      {/if}
      {#if noteTitle || noteDescription}
        <div class="preview-note">
          <Icon name="message-square" size={16} />
          <div>
            {#if noteTitle}<b>{noteTitle}</b>{/if}
            {#if noteDescription}<p>{noteDescription}</p>{/if}
          </div>
        </div>
      {/if}
    </div>
    {#if people.length || footerLabel}
      <div class="preview-footer">
        <span class="preview-people">
          {#each people as initials}<span class="preview-avatar small">{initials}</span>{/each}
          {#if footerLabel}<span class="preview-footer-label">{footerLabel}</span>{/if}
        </span>
        <Icon name="link" size={14} />
      </div>
    {/if}
  </div>
  {#if caption}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
  .preview-window { margin: 0; display: grid; gap: var(--space-3); }
  .preview-frame {
    overflow: hidden;
    background: var(--surface);
    border: var(--control-border-width) solid var(--line-strong);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
  }
  .preview-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background: var(--surface-sunken);
    border-bottom: var(--control-border-width) solid var(--line);
  }
  .preview-crumbs {
    display: flex;
    align-items: center;
    gap: var(--crumbs-gap);
    min-width: 0;
    color: var(--muted);
    font-size: var(--font-size-ui);
  }
  .preview-crumbs [aria-current] { color: var(--ink); font-weight: var(--font-weight-label); }
  .preview-content { display: grid; gap: var(--space-4); padding: var(--space-4); }
  .preview-head {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-4) var(--space-4);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-lg);
  }
  .preview-eyebrow { margin: 0; color: var(--muted); font-size: var(--font-size-ui); }
  h3 {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--font-size-title);
    line-height: var(--line-height-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .preview-scope {
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin: 0;
    color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-meta);
  }
  .preview-scope span { display: inline-flex; align-items: center; gap: var(--space-1); }
  .preview-scope b { color: var(--muted); font-weight: var(--font-weight-normal); }
  .preview-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-1); }
  .preview-steps li {
    display: grid;
    grid-template-columns: var(--space-8) 1fr auto;
    gap: var(--space-3);
    align-items: start;
    padding: var(--space-3);
    border-radius: var(--radius);
  }
  .preview-steps li.open { background: var(--surface-sunken); }
  .preview-steps b { display: block; color: var(--ink); font-size: var(--font-size-ui); font-weight: 600; }
  .preview-steps p { margin: calc(var(--space-1) / 2) 0 0; color: var(--muted); font-size: var(--font-size-ui); line-height: var(--line-height-small); }
  .preview-steps code { padding-top: calc(var(--space-1) / 2); color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-meta); }
  .preview-avatar {
    display: inline-grid; place-items: center;
    width: var(--avatar-size); height: var(--avatar-size);
    border-radius: var(--radius-full);
    background: var(--avatar-bg); color: var(--avatar-ink);
    font-size: var(--font-size-meta); font-weight: 600;
  }
  .preview-avatar.agent { border-radius: var(--radius); background: var(--avatar-agent-bg); color: var(--avatar-agent-ink); }
  .preview-avatar.icon { border-radius: var(--radius); color: var(--link); }
  .preview-avatar.small {
    width: var(--space-6); height: var(--space-6); margin-left: calc(-1 * var(--space-1));
    border: 2px solid var(--surface-sunken);
  }
  .preview-meter { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-2); color: var(--muted); font-size: var(--font-size-meta); }
  .preview-track { flex: 1; height: var(--progress-height); overflow: hidden; background: var(--progress-track); border-radius: var(--radius-full); }
  .preview-track i { display: block; height: 100%; border-radius: inherit; background: var(--chart-1); }
  .preview-track.highlight i { background: var(--signal); }
  .preview-note {
    display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: start;
    padding: var(--space-3) var(--space-4);
    border: var(--control-border-width) solid var(--signal); border-radius: var(--radius-lg);
    background: var(--highlight); color: var(--ink);
  }
  .preview-note b { display: block; font-size: var(--font-size-ui); font-weight: 600; }
  .preview-note p { margin: calc(var(--space-1) / 2) 0 0; font-size: var(--font-size-ui); line-height: var(--line-height-small); }
  .preview-footer {
    display: flex; justify-content: space-between; align-items: center; gap: var(--space-3);
    padding: var(--space-3) var(--space-4); border-top: var(--control-border-width) solid var(--line);
    background: var(--surface-sunken); color: var(--muted); font-size: var(--font-size-nested);
  }
  .preview-people { display: flex; align-items: center; padding-left: var(--space-1); }
  .preview-footer-label { margin-left: var(--space-3); }
  figcaption { color: var(--muted); font-size: var(--font-size-nested); line-height: var(--line-height-small); }
</style>
