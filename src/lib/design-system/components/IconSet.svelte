<script lang="ts">
  import spriteUrl from '../assets/icons.svg?url';
  import { iconCatalog, iconSvg, type IconCategory } from '../icons.js';
  import Combobox from './Combobox.svelte';
  import Filter from './Filter.svelte';
  import Icon, { type IconTheme } from './Icon.svelte';

  let { category = $bindable('all'), query = $bindable(''), theme = 'light' }: { category?: 'all' | IconCategory; query?: string; theme?: IconTheme } = $props();
  let size = $state('24');
  let selectedName = $state('traces');
  let copied = $state('');
  let copyError = $state('');
  const groups: IconCategory[] = ['Telemetry', 'Infrastructure', 'General'];
  const selected = $derived(iconCatalog.find(icon => icon.name === selectedName) ?? iconCatalog[0]);
  const filtered = $derived(iconCatalog.filter(icon => (category === 'all' || icon.category === category) &&
    `${icon.name} ${icon.label} ${icon.tags}`.toLowerCase().includes(query.trim().toLowerCase())));
  const componentUsage = $derived(`<Icon name="${selected.name}" size={${size}} theme="${theme}" />`);
  const spriteColor = $derived(theme === 'dark' ? 'var(--icon-dark-color)' : 'var(--icon-light-color)');
  const spriteUsage = $derived(`<svg width="${size}" height="${size}" role="img" aria-label="${selected.label}" style="color: ${spriteColor}">\n  <use href="${spriteUrl}#corridora-${selected.name}" />\n</svg>`);
  async function copy(value: string, label: string) {
    copied = ''; copyError = '';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable. Select the usage code or use Download SVG.');
      await navigator.clipboard.writeText(value); copied = `${label} copied.`;
    } catch (error) { copyError = error instanceof Error ? error.message : 'Could not copy the icon.'; }
  }
  function select(name: string) { selectedName = name; copied = ''; copyError = ''; }
  function downloadSvg() {
    const url = URL.createObjectURL(new Blob([iconSvg(selected.name)], { type: 'image/svg+xml' }));
    const link = document.createElement('a'); link.href = url; link.download = `corridora-${selected.name}.svg`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

<div class="icon-set" class:dark={theme === 'dark'} data-icon-theme={theme}>
  <div class="icon-controls">
    <Filter inputType="search" showLabel={false} bind:value={query} label="Search icons" placeholder="Search names, signals, or uses…"/>
    <Filter type="combobox" label="Icon category" showLabel={false} value={category} options={[{value:'all',label:'All icons'},...groups.map(group=>({value:group,label:group}))]}
      onchange={value => category = value as typeof category}/>
    <Combobox label="Icon size" showLabel={false} bind:value={size} options={['16','20','24','32'].map(value=>({value,label:`${value}px`}))} compact/>
  </div>
  <p class="icon-summary" role="status">{filtered.length} of {iconCatalog.length} icons · 24 × 24 grid · {theme === 'dark' ? 'Dark' : 'Light'} theme</p>
  <div class="icon-workbench">
    <div class="icon-gallery" role="group" aria-label="Available icons">
      {#each filtered as icon (icon.name)}
        <button type="button" class="icon-tile" class:selected={selected.name === icon.name} aria-pressed={selected.name === icon.name}
          aria-label={`Select ${icon.label} icon`} title={`${icon.label} · ${icon.category}`} onclick={() => select(icon.name)}>
          <span class="tile-symbol"><Icon name={icon.name} size={Number(size)} {theme}/></span><code>{icon.name}</code>
        </button>
      {:else}<p class="icons-empty">No icons match. Try another name or category.</p>{/each}
    </div>
    <section class="icon-detail" aria-label="Selected icon usage">
      <div class="selected-icon"><Icon name={selected.name} size={36} label={selected.label} {theme}/><div><b>{selected.label}</b><small>{selected.category} · {selected.name}</small></div></div>
      <h4>Svelte component</h4><pre><code>{componentUsage}</code></pre>
      <button type="button" class="icon-action" onclick={() => copy(componentUsage,'Component usage')}><Icon name="copy" size={12} {theme}/>Copy component</button>
      <h4>SVG sprite</h4>
      <div class="sprite-example"><svg width={Number(size)} height={Number(size)} viewBox="0 0 24 24" aria-label={`${selected.label} sprite preview`} role="img" style:color={spriteColor}><use href={`${spriteUrl}#corridora-${selected.name}`}/></svg><span>Same icon as an SVG sprite</span></div>
      <pre><code>{spriteUsage}</code></pre>
      <div class="icon-actions"><button type="button" class="icon-action" onclick={() => copy(spriteUsage,'Sprite usage')}><Icon name="copy" size={12} {theme}/>Copy sprite</button>
        <button type="button" class="icon-action" onclick={() => copy(iconSvg(selected.name),'SVG')}><Icon name="code" size={12} {theme}/>Copy SVG</button>
        <button type="button" class="icon-action" onclick={downloadSvg}><Icon name="download" size={12} {theme}/>Download SVG</button>
        <a class="icon-action" href={`${spriteUrl}`} download="corridora-icons.svg"><Icon name="download" size={12} {theme}/>Download sprite set</a></div>
      <p class="icon-status" role="status">{copied}</p>{#if copyError}<p class="icon-error" role="alert">{copyError}</p>{/if}
      <p class="icon-note">Icons beside text are decorative. Add <code>label="…"</code> to give a standalone icon an accessible name.</p>
    </section>
  </div>
</div>

<style>
  .icon-set {
    color: var(--ink);
    font-size: 11px;
  }
  .icon-set.dark {
    --ink: var(--color-white);
    --muted: var(--sidebar-muted);
    --surface: var(--site-blue);
    --surface-raised: color-mix(in srgb, var(--site-blue) 85%, var(--color-white));
    --line: var(--sidebar-muted);
    --control-border: var(--sidebar-muted);
    --purple: var(--color-white);
    --code-bg: var(--surface-raised);
    --table-detail-bg: var(--surface-raised);
    --button-hover-bg: var(--surface-raised);
    --button-hover-ink: var(--color-white);
    padding: 16px;
    border-radius: var(--radius);
    background: var(--navy);
  }
  .icon-controls {
    --icon-light-color: currentColor;
    --icon-dark-color: currentColor;
    display: grid;
    grid-template-columns: minmax(140px, 1fr) 160px 85px;
    gap: 10px;
    align-items: center;
  }
  .icon-controls :global(.filter-search) {
    min-width: 0;
  }
  .icon-summary {
    margin: 10px 0 12px;
    color: var(--muted);
    font-size: 11px;
  }
  .icon-workbench {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 290px;
    gap: 16px;
    align-items: start;
  }
  .icon-gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 7px;
    max-height: 376px;
    overflow: auto;
    padding: 2px;
    align-content: start;
  }
  .icon-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 78px;
    padding: 9px 4px;
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--surface);
    color: inherit;
    font: inherit;
  }
  .tile-symbol {
    display: grid;
    place-items: center;
    height: 34px;
  }
  .icon-tile code {
    max-width: 100%;
    font-size: 11px;
    overflow-wrap: anywhere;
  }
  .icon-tile.selected {
    color: var(--purple);
    border-color: currentColor;
    background: var(--table-detail-bg);
  }
  .icon-tile:hover,
  .icon-tile:focus-visible {
    border-color: var(--site-blue);
    background: var(--site-blue);
    color: var(--color-white);
  }
  .dark .icon-tile:hover,
  .dark .icon-tile:focus-visible {
    border-color: var(--color-white);
    background: var(--color-white);
    color: var(--site-blue);
  }
  .icon-detail {
    min-width: 0;
    padding-left: 16px;
    border-left: 1px solid var(--line);
  }
  .selected-icon {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 42px;
    color: var(--purple);
  }
  .selected-icon b {
    display: block;
    font-size: 12px;
    color: var(--ink);
  }
  .selected-icon small {
    display: block;
    color: var(--muted);
    margin-top: 4px;
    font-size: 11px;
  }
  h4 {
    margin: 14px 0 6px;
    font-size: 11px;
    font-weight: 500;
  }
  pre {
    margin: 0 0 7px;
    padding: 8px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--code-bg);
    font-size: 11px;
    line-height: 1.6;
    overflow: auto;
  }
  .icon-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .icon-action {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 7px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--surface);
    color: inherit;
    text-decoration: none;
    font: inherit;
    font-size: 11px;
  }
  .icon-action:hover,
  .icon-action:focus-visible {
    border-color: var(--site-blue);
    background: var(--site-blue);
    color: var(--color-white);
  }
  .dark .icon-action:hover,
  .dark .icon-action:focus-visible {
    border-color: var(--color-white);
    background: var(--color-white);
    color: var(--site-blue);
  }
  .sprite-example {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 7px;
    color: var(--muted);
    font-size: 11px;
  }
  .sprite-example svg {
    flex-shrink: 0;
    color: var(--purple);
  }
  .icon-note,
  .icon-status {
    font-size: 11px;
    line-height: 1.6;
    margin: 7px 0 0;
    color: var(--muted);
  }
  .icon-status:empty {
    display: none;
  }
  .icon-error {
    font-size: 11px;
    line-height: 1.6;
    margin: 7px 0 0;
    color: var(--theme-danger);
  }
  .icons-empty {
    grid-column: 1 / -1;
    padding: 25px 10px;
    text-align: center;
    color: var(--muted);
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--purple);
    outline-offset: 2px;
  }
  @media (max-width: 1000px) {
    .icon-workbench {
      grid-template-columns: minmax(0, 1fr);
    }
    .icon-detail {
      border-left: 0;
      border-top: 1px solid var(--line);
      padding: 12px 0 0;
    }
    .icon-gallery {
      max-height: 290px;
    }
  }
  @media (max-width: 600px) {
    .icon-controls {
      grid-template-columns: minmax(0, 1fr) 85px;
    }
    .icon-controls :global(.filter-search) {
      grid-column: 1 / -1;
    }
  }
</style>
