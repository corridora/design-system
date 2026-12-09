<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { SearchInput, SelectField, ThemeSwitcher } from '../lib/index';
  import { categories, componentHref, components } from './catalog';
  import { foundations } from './foundations';
  import FoundationPage from './FoundationPage.svelte';
  import ComponentPreview from './ComponentPreview.svelte';

  let query = $state('');
  let category = $state('');
  let mounted = $state(false);
  onMount(() => { mounted = true; });
  const requested = $derived(page.params.component ?? (mounted ? page.url.searchParams.get('component') : null) ?? 'Panel');
  const selected = $derived(components.find(component => component.name === requested));
  const foundation = $derived(mounted ? foundations.find(entry => entry.id === page.url.searchParams.get('foundation')) : undefined);
  const filtered = $derived(components.filter(component =>
    (!category || component.category === category) &&
    query.toLowerCase().trim().split(/\s+/).every(word => `${component.name} ${component.category}`.toLowerCase().includes(word)),
  ));
</script>

<svelte:head>
  <title>{foundation?.name ?? selected?.name ?? 'Components'} · Corridora component gallery</title>
  <meta name="description" content="Explore every shared Svelte component, with synthetic examples, source code, themes, and design foundations." />
</svelte:head>

<main>
  <header class="title">
    <div><h1>Corridora component gallery</h1><p>{components.length} components · Live examples with synthetic data</p></div>
    <ThemeSwitcher />
  </header>
  <nav class="foundations" aria-label="Gallery sections">
    <a href="/design-system/" aria-current={!foundation ? 'page' : undefined}>Components</a>
    {#each foundations as entry}
      <a href={`/design-system/?foundation=${entry.id}`} aria-current={foundation?.id === entry.id ? 'page' : undefined}>{entry.name}</a>
    {/each}
  </nav>
  {#if foundation}
    <FoundationPage {foundation} openComponent={name => { window.location.href = componentHref(name); }} />
  {:else}
    <div class="catalog">
      <aside aria-label="Component catalog">
        <SearchInput label="Search components" placeholder="Search components…" bind:value={query} debounceMs={0} />
        <SelectField label="Category" bind:value={category} options={[{ value: '', label: 'All categories' }, ...categories.map(value => ({ value, label: value }))]} />
        <p class="count" role="status">{filtered.length} of {components.length} components</p>
        <nav class="component-list" aria-label="Components">
          {#each filtered as component}
            <a href={componentHref(component.name)} aria-current={selected?.name === component.name ? 'page' : undefined}>{component.name}</a>
          {:else}
            <p>No components match your search.</p>
          {/each}
        </nav>
      </aside>
      <section class="component" aria-label="Selected component">
        {#if selected}
          <header><p class="category">{selected.category}</p><h2>{selected.name}</h2><code>{selected.path}</code></header>
          <div class="example">
            {#key selected.name}<ComponentPreview name={selected.name} />{/key}
          </div>
          {#key selected.name}
            <details class="source"><summary>Component source</summary>
              {#await selected.loadSource()}<p>Loading source…</p>
              {:then source}<pre><code>{source}</code></pre>
              {:catch}<p>Unable to load the component source.</p>{/await}
            </details>
          {/key}
        {:else}
          <h2>Component not found</h2><p>Select a component from the catalog.</p>
        {/if}
      </section>
    </div>
  {/if}
</main>

<style>
  main { max-width: 100rem; margin: 0 auto; padding: var(--space-6); }
  h1, h2 { margin: 0; }
  .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; margin-bottom: var(--space-5); }
  .title p, .count, .category { color: var(--muted); margin: var(--space-2) 0; }
  .foundations { display: flex; flex-wrap: wrap; gap: var(--space-2); border-bottom: 1px solid var(--line); padding-bottom: var(--space-4); margin-bottom: var(--space-6); }
  nav a { color: var(--ink); padding: var(--space-2) var(--space-3); border-radius: var(--radius); text-decoration: none; }
  nav a:hover { background: var(--surface-raised); }
  nav a[aria-current='page'] { background: var(--selected); color: var(--selected-ink); font-weight: 600; }
  .catalog { display: grid; grid-template-columns: 18rem minmax(0, 1fr); gap: var(--space-6); align-items: start; }
  aside { display: grid; gap: var(--space-3); position: sticky; top: var(--space-4); max-height: calc(100dvh - var(--space-8)); }
  .component-list { display: grid; align-content: start; min-height: 0; overflow-y: auto; scrollbar-gutter: stable; }
  .component-list a { overflow-wrap: anywhere; }
  .component { min-width: 0; display: grid; gap: var(--space-5); }
  .component header code { display: block; overflow-wrap: anywhere; margin-top: var(--space-3); color: var(--muted); font-size: var(--font-size-code); }
  .example { padding: var(--space-5); background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); min-width: 0; }
  .source { min-width: 0; }
  summary { cursor: pointer; }
  pre { max-height: 32rem; overflow: auto; padding: var(--space-4); background: var(--surface-sunken); font-size: var(--font-size-code); }
  @media (max-width: 800px) {
    main { padding: var(--space-4); }
    .catalog { grid-template-columns: minmax(0, 1fr); }
    aside { position: static; max-height: none; }
    .component-list { max-height: 14rem; }
    .example { padding: var(--space-3); }
  }
</style>
