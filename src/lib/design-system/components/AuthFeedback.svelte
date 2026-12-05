<script lang="ts">let {message='',tone='info'}:{message?:string;tone?:'info'|'success'|'error'}=$props();</script>
{#if message}<p class={`auth-feedback ${tone}`} role={tone==='error'?'alert':'status'}>{message}</p>{/if}
<style>
  /* Brand alert (compact, text-only): tinted status fill, 30% status border, radius-lg. */
  .auth-feedback {
    --feedback-accent: var(--info);
    padding: var(--alert-padding);
    margin: 0 0 var(--space-3);
    border: 1px solid color-mix(in srgb, var(--feedback-accent) var(--alert-border-mix), transparent);
    border-radius: var(--alert-radius);
    background: var(--info-bg);
    font-size: var(--alert-text-font-size);
    line-height: var(--alert-text-line-height);
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .success {
    --feedback-accent: var(--success);
    color: var(--success);
    background: var(--success-bg);
  }
  .error {
    --feedback-accent: var(--danger);
    color: var(--danger);
    background: var(--danger-bg);
  }
</style>
