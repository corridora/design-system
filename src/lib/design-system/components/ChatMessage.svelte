<script lang="ts">
  import BrandMark from './BrandMark.svelte';
  import type { Snippet } from 'svelte';
  let { role = 'assistant', author = '', meta = '', label, delay, thinking = false, children, actions }: {
    role?: 'user' | 'assistant' | 'note'; author?: string; meta?: string; label?: string;
    /** Optional entrance delay (CSS time) for scripted previews; omitted, the default chat motion is unchanged. */
    delay?: string;
    /** Scripted previews: show "thinking" dots for --delay-message-think before the reply's blocks arrive. */
    thinking?: boolean;
    children: Snippet; actions?: Snippet;
  } = $props();
  const name = $derived(author || (role === 'user' ? 'You' : role === 'assistant' ? 'Corridora' : 'Note'));
  const initial = $derived(name.trim().charAt(0).toUpperCase() || '?');
</script>

<li class="chat-message chat-message--{role}" data-thinking={thinking || undefined} style:animation-delay={delay} style:--delay-message-reply={delay} aria-label={label ?? `${name}${meta ? `, ${meta}` : ''}`}>
  {#if role === 'assistant'}<span class="avatar avatar--mark" aria-hidden="true"><BrandMark size="100%"/></span>{:else}<span class="avatar" aria-hidden="true">{initial}</span>{/if}
  <div class="body">
    <header><strong>{name}</strong>{#if meta}<span class="meta">{meta}</span>{/if}</header>
    {#if thinking}<span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span>{/if}
    <div class="content">{@render children()}</div>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</li>

<style>
  .chat-message {
    display: grid;
    grid-template-columns: var(--space-8) minmax(0, 1fr);
    gap: var(--space-3);
    align-items: start;
    min-width: 0;
    color: var(--ink);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .avatar {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: var(--avatar-size);
    height: var(--avatar-size);
    border-radius: var(--radius-full);
    border: 2px solid var(--surface);
    background: var(--avatar-bg);
    color: var(--avatar-ink);
    font-family: var(--font-sans);
    font-size: var(--font-size-nested);
    font-weight: 600;
    line-height: 1;
    position: relative;
  }
  .chat-message--assistant .avatar {
    border-radius: var(--radius);
    background: var(--avatar-agent-bg);
    color: var(--avatar-agent-ink);
  }
  .avatar--mark { overflow: hidden; background: none; }
  .body {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }
  header {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  header strong {
    font-family: var(--font-display, var(--font-sans));
    font-weight: var(--font-weight-label);
  }
  .meta {
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .content {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
  }
  .content :global(p) {
    margin: 0;
  }
  /* The user's turn is a compact brief: right-aligned, navy-edged, never a generic gray bubble. */
  .chat-message--user {
    grid-template-columns: minmax(0, 1fr) var(--space-8);
  }
  .chat-message--user .avatar {
    grid-column: 2;
    grid-row: 1;
  }
  .chat-message--user .body {
    grid-column: 1;
    grid-row: 1;
    justify-items: end;
  }
  .chat-message--user .content {
    max-width: min(100%, 560px);
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    border-end-end-radius: var(--radius-sm);
    background: var(--selected);
    color: var(--ink);
    box-shadow: var(--shadow-xs);
    text-align: start;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .chat-message--user .actions {
    justify-content: flex-end;
  }
  .chat-message--note .content {
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2);
    color: var(--muted);
    font-size: var(--font-size-meta);
  }
  /* Messages rise in; the reply follows the question, and its blocks (evidence cards) stagger. */
  @keyframes chat-rise {
    from { opacity: 0; transform: translateY(var(--motion-rise)); }
    to { opacity: 1; transform: none; }
  }
  .chat-message { --message-think-offset: 0ms; animation: chat-rise var(--duration-message) var(--ease) backwards; }
  .chat-message[data-thinking] { --message-think-offset: var(--delay-message-think); }
  .chat-message--assistant { animation-delay: var(--delay-message-reply); }
  .chat-message--assistant .content > :global(*) { animation: chat-rise var(--duration-message) var(--ease) backwards; }
  .chat-message--assistant .content > :global(:nth-child(1)) { animation-delay: calc(var(--delay-message-reply) + var(--message-think-offset) + var(--delay-message-stagger)); }
  .chat-message--assistant .content > :global(:nth-child(2)) { animation-delay: calc(var(--delay-message-reply) + var(--message-think-offset) + 2 * var(--delay-message-stagger)); }
  .chat-message--assistant .content > :global(:nth-child(3)) { animation-delay: calc(var(--delay-message-reply) + var(--message-think-offset) + 3 * var(--delay-message-stagger)); }
  .chat-message--assistant .content > :global(:nth-child(n + 4)) { animation-delay: calc(var(--delay-message-reply) + var(--message-think-offset) + 4 * var(--delay-message-stagger)); }
  /* Finish entrance motion when a dialog opens so its fixed layers escape the animated stacking context. */
  .chat-message:has(:global([aria-modal="true"])),
  .chat-message--assistant .content > :global(:has([aria-modal="true"])) {
    animation-duration: 0s;
    animation-delay: 0s;
  }
  /* Thinking beat: dots sit in the content's grid cell (no layout shift), show while the reply is composed, then fade as its first block rises. */
  .thinking {
    grid-row: 2;
    grid-column: 1;
    align-self: start;
    display: inline-flex;
    gap: calc(var(--thinking-dot-size) / 2);
    padding-block: var(--space-2);
    color: var(--muted);
    opacity: 0;
    animation: chat-think-window var(--delay-message-think) var(--ease) both;
    animation-delay: calc(var(--delay-message-reply) + var(--duration-message) / 2);
    pointer-events: none;
  }
  [data-thinking] .body > header { grid-row: 1; }
  [data-thinking] .content { grid-row: 2; grid-column: 1; }
  .thinking i {
    width: var(--thinking-dot-size); height: var(--thinking-dot-size); border-radius: var(--radius-full);
    background: currentColor; animation: chat-think-dot calc(var(--duration-message) * 3) var(--ease) 2;
  }
  .thinking i:nth-child(2) { animation-delay: calc(var(--duration-message) / 2); }
  .thinking i:nth-child(3) { animation-delay: var(--duration-message); }
  @keyframes chat-think-window {
    0% { opacity: 0; }
    15%, 88% { opacity: 1; }
    100% { opacity: 0; }
  }
  @keyframes chat-think-dot {
    0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
    40% { opacity: 1; transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .chat-message, .chat-message--assistant .content > :global(*) { animation: none; }
    .thinking { display: none; }
  }
</style>
