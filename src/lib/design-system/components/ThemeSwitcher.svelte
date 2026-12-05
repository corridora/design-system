<script lang="ts">
  import { onMount } from 'svelte';

  let { persistState = true }: { persistState?: boolean } = $props();
  const storageKey = 'corridora.theme.v13';
  const themes = ['classic', 'dark'];
  let theme = $state('classic');

  function applyTheme(value: string | null) {
    theme = value && themes.includes(value) ? value : 'classic';
    document.documentElement.dataset.theme = theme;
  }
  onMount(() => {
    const previous = document.documentElement.dataset.theme;
    let saved = previous ?? null;
    if (persistState) {
      try { saved = localStorage.getItem(storageKey) ?? saved; } catch { /* Storage is optional. */ }
    }
    applyTheme(saved);
    function sync(event: StorageEvent) {
      if (persistState && event.storageArea === localStorage && (event.key === storageKey || event.key === null)) {
        applyTheme(event.newValue);
      }
    }
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      if (!persistState) {
        if (previous === undefined) delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = previous;
      }
    };
  });
  function changeTheme(event: Event) {
    applyTheme((event.currentTarget as HTMLSelectElement).value);
    if (persistState) {
      try { localStorage.setItem(storageKey, theme); } catch { /* The current theme still works. */ }
    }
  }
</script>

<div class="theme-switcher">
  <select aria-label="Theme" value={theme} onchange={changeTheme}>
    {#each themes as value}<option {value}>{value[0].toUpperCase() + value.slice(1)}</option>{/each}
  </select>
</div>

<style>
  .theme-switcher {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  select {
    width: 7rem;
  }
  @media (max-width: 700px) {
    select {
      width: 6.5rem;
    }
  }
</style>
