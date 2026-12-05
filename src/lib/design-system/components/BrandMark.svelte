<script lang="ts">
  // The Corridora mark from the brand pack (logo/corridora-mark.svg), drawn with brand-mark tokens.
  let { size = 'var(--space-10)', label = '' }: { size?: string; label?: string } = $props();
</script>

<svg class="brand-mark" viewBox="0 0 64 64" style:width={size} style:height={size}
  role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  <rect width="64" height="64" rx="12" fill="var(--brand-mark-bg)"/>
  <path d="M46 19H25A6 6 0 0 0 19 25V39A6 6 0 0 0 25 45H46" fill="none" stroke="var(--brand-mark-ink)" stroke-width="7" stroke-linejoin="round"/>
</svg>

<style>
  .brand-mark { display: block; flex: none; }
</style>
