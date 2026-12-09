<script lang="ts">
  import FormField from './FormField.svelte';
  let { label, value = $bindable(''), hint = '', hintDisplay = 'inline', error = '', rows = 5, maxlength = 65536,
    disabled = false, placeholder = '', required = false }: {
    label: string; value?: string; hint?: string; hintDisplay?: 'inline' | 'tooltip'; error?: string; rows?: number;
    maxlength?: number; disabled?: boolean; placeholder?: string; required?: boolean;
  } = $props();
  const id = $props.id();
</script>

<FormField {id} {label} {hint} {hintDisplay} {error} {required}>
  <textarea {id} bind:value {rows} {maxlength} {disabled} {placeholder} {required}
    spellcheck="false" autocapitalize="off" autocomplete="off"
    aria-invalid={!!error || undefined} aria-describedby={[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined}></textarea>
</FormField>

<style>textarea { resize: vertical; font-family: var(--font-mono, monospace); }</style>
