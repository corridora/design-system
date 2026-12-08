<script lang="ts">
import { onMount } from "svelte";
import DataTable from "../lib/design-system/components/DataTable.svelte";
import ButtonGroup from "../lib/design-system/components/ButtonGroup.svelte";
import Icon from "../lib/design-system/components/Icon.svelte";
import BrandMark from "../lib/design-system/components/BrandMark.svelte";
import IconSet from "../lib/design-system/components/IconSet.svelte";
import { iconCatalog } from "../lib/design-system/icons.ts";
import {
  brandRules,
  colorGroups,
  contrast,
  contrastGrade,
  durationTokens,
  durationUsage,
  easingTokens,
  fontFamilies,
  parseColor,
  radiusTokens,
  radiusUsage,
  shadowTokens,
  shadowUsage,
  spacingTokens,
  toHex,
  typeScale,
  type Foundation,
  type Rgb,
} from "./foundations";

let {
  foundation,
  openComponent,
}: { foundation: Foundation; openComponent: (name: string) => void } = $props();

let values = $state<Record<string, string>>({});
let colors = $state<Record<string, Rgb | null>>({});
let theme = $state("classic");
let probe = $state<HTMLElement>();
let played = $state(false);
let reducedMotion = $state(false);
let iconSetDark = $state(false);
let tableDensity = $state<'comfortable' | 'compact'>('comfortable');
const densityRows = [
  { service: 'checkout', spans: 1204, duration: '612 ms' },
  { service: 'payment', spans: 318, duration: '140 ms' },
  { service: 'frontend', spans: 42, duration: '38 ms' },
];

const allNames = [
  ...colorGroups.flatMap((group) => group.tokens.map((token) => token.name)),
  ...fontFamilies.map((font) => font.token),
  ...typeScale.flatMap((entry) => [entry.size, entry.lineHeight, entry.weight]),
  ...spacingTokens,
  ...radiusTokens,
  ...shadowTokens,
  ...durationTokens,
  ...easingTokens,
  "--display-track",
];
const colorNames = colorGroups.flatMap((group) => group.tokens.map((token) => token.name));

function readTokens() {
  const styles = getComputedStyle(document.documentElement);
  values = Object.fromEntries(allNames.map((name) => [name, styles.getPropertyValue(name).trim()]));
  if (!probe) return;
  const next: Record<string, Rgb | null> = {};
  for (const name of colorNames) {
    probe.style.color = `var(${name})`;
    next[name] = parseColor(getComputedStyle(probe).color);
  }
  colors = next;
  theme = document.documentElement.dataset.theme ?? "classic";
}

onMount(() => {
  const previousTheme = document.documentElement.dataset.theme;
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion = () => (reducedMotion = motionQuery.matches);
  syncMotion();
  motionQuery.addEventListener("change", syncMotion);
  readTokens();
  // Re-read on theme changes so every value stays live.
  const observer = new MutationObserver(() => readTokens());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style", "class"] });
  return () => {
    observer.disconnect();
    motionQuery.removeEventListener("change", syncMotion);
    if (previousTheme === undefined) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = previousTheme;
  };
});

function previewTheme(next: string) {
  document.documentElement.dataset.theme = next;
}

const ratio = (name: string, on = "--surface") => {
  const fg = colors[name];
  const bg = colors[on];
  return fg && bg ? contrast(fg, bg) : null;
};
const hex = (name: string) => {
  const color = colors[name];
  return color ? toHex(color) : values[name] || "…";
};
const px = (value?: string) => value || "…";
const msValue = (value?: string) => {
  if (!value) return 0;
  return value.endsWith("ms") ? parseFloat(value) : parseFloat(value) * 1000;
};

function replay() {
  played = false;
  requestAnimationFrame(() => requestAnimationFrame(() => (played = true)));
}
</script>

<span class="color-probe" bind:this={probe} aria-hidden="true"></span>

<header class="foundation-heading">
  <div>
    <span class="foundation-tag">Foundations</span>
    <h2>{foundation.name}</h2>
    <p>{foundation.description}</p>
  </div>
  <div class="theme-preview" role="group" aria-label="Preview theme">
    {#each [["classic", "Light"], ["dark", "Dark"]] as [value, label]}
      <button aria-pressed={theme === value} onclick={() => previewTheme(value)}>{label}</button>
    {/each}
  </div>
</header>
<p class="live-note">
  <span class="ready-dot"></span>Values are read live from <code>tokens.css</code> in the {theme === "dark"
    ? "dark"
    : "light"} theme.
</p>

{#if foundation.id === "color"}
  <section class="token-section" aria-label="Brand usage rules">
    <div class="section-heading"><h3>V4 Signal</h3><p>Navy, signal yellow, and blue each have a job. System sans-serif carries headings and interface text; system monospace aligns the data.</p></div>
    <dl class="brand-rules">
      {#each brandRules as rule}<div><dt>{rule.title}</dt><dd>{rule.description}</dd></div>{/each}
    </dl>
  </section>
  {#each colorGroups as group}
    <section class="token-section" aria-labelledby={`color-${group.name}`}>
      <div class="section-heading">
        <h3 id={`color-${group.name}`}>{group.name}</h3>
        <p>{group.description}</p>
      </div>
      <div class="swatch-grid">
        {#each group.tokens as token}
          {@const r = token.text ? ratio(token.name, token.on) : null}
          <article class="swatch">
            <div class="swatch-chip" style:background={`var(${token.name})`}>
              {#if token.text}
                <span
                  class="swatch-text"
                  style:color={`var(${token.name})`}
                  style:background={`var(${token.on ?? "--surface"})`}>Aa</span
                >
              {/if}
            </div>
            <div class="swatch-meta">
              <b>{token.label}</b>
              <code>{token.name}</code>
              <span class="token-value">{hex(token.name)}</span>
              {#if r}
                <span class="contrast" class:fails={r < 4.5}>
                  {r.toFixed(2)}:1 on {(token.on ?? "--surface").slice(2)} · {contrastGrade(r)}
                </span>
              {/if}
            </div>
          </article>
        {/each}
      </div>
    </section>
  {/each}
{:else if foundation.id === "typography"}
  <section class="token-section" aria-labelledby="type-families">
    <div class="section-heading">
      <h3 id="type-families">Typefaces</h3>
      <p>System fonts follow your device. These examples show the CSS weights used for each role; their appearance depends on the fonts your operating system provides. No font downloads are required.</p>
    </div>
    <div class="font-grid">
      {#each fontFamilies as font}
        <article class="font-card">
          <div class="font-card-head">
            <span>{font.role}</span><code>{font.token}</code>
          </div>
          <div class="font-specimen" style:font-family={`var(${font.token})`}>{font.family}</div>
          <p class="font-sample" style:font-family={`var(${font.token})`}>{font.specimen}</p>
          <div class="weights">
            {#each font.weights as weight}
              <span style:font-family={`var(${font.token})`} style:font-weight={weight}>
                Aa <small>{weight}</small>
              </span>
            {/each}
          </div>
          <p class="font-usage">{font.usage}</p>
          <code class="token-value stack">{px(values[font.token])}</code>
        </article>
      {/each}
    </div>
  </section>
  <section class="token-section" aria-labelledby="type-scale">
    <div class="section-heading">
      <h3 id="type-scale">Type scale</h3>
      <p>Size and line-height tokens. Pair every size with its line height.</p>
    </div>
    <div class="scale-list">
      {#each typeScale as entry}
        <div class="scale-row">
          <div class="scale-meta">
            <b>{entry.name}</b>
            <code>{entry.size}</code>
            <span class="token-value">{px(values[entry.size])} / {px(values[entry.lineHeight])}</span>
            <small>{entry.usage}</small>
          </div>
          <p
            class="scale-sample"
            style:font-family={`var(${entry.font})`}
            style:font-size={`var(${entry.size})`}
            style:line-height={`var(${entry.lineHeight})`}
            style:font-weight={`var(${entry.weight})`}
            style:letter-spacing={entry.font === "--font-display" ? "var(--display-track)" : null}
          >
            {entry.sample}
          </p>
        </div>
      {/each}
    </div>
  </section>
{:else if foundation.id === "spacing"}
  <section class="token-section" aria-label="Spacing scale">
    <div class="section-heading">
      <h3>Scale</h3>
      <p>Use these steps for padding and gaps; component tokens such as --control-gap alias them.</p>
    </div>
    <div class="scale-list">
      {#each spacingTokens as name}
        <div class="bar-row">
          <code>{name}</code>
          <span class="token-value">{px(values[name])}</span>
          <span class="space-bar" style:width={`var(${name})`}></span>
        </div>
      {/each}
    </div>
  </section>
  <section class="token-section" aria-label="Table density example">
    <div class="section-heading"><h3>Table density</h3><p>Illustrative records. Comfortable rows use 40px; compact rows use 30px. Both retain the same measurements and units.</p></div>
    <ButtonGroup label="Example table density">
      <button type="button" aria-pressed={tableDensity === 'comfortable'} onclick={() => tableDensity = 'comfortable'}>Comfortable</button>
      <button type="button" aria-pressed={tableDensity === 'compact'} onclick={() => tableDensity = 'compact'}>Compact</button>
    </ButtonGroup>
    <DataTable rows={densityRows} density={tableDensity} label="Table density · illustrative service measurements"
      columns={[{ key: 'service', label: 'Service' }, { key: 'spans', label: 'Spans', numeric: true }, { key: 'duration', label: 'Duration', numeric: true }]}
      showFiltering={false} showPagination={false} expandable={false}/>
  </section>
{:else if foundation.id === "radius"}
  <section class="token-section" aria-label="Radius scale">
    <div class="section-heading">
      <h3>Corners</h3>
      <p>
        Chips and tags use <code>--radius-sm</code>, not a pill. Keep <code>--radius-full</code> for avatars and status
        dots.
      </p>
    </div>
    <div class="sample-grid">
      {#each radiusTokens as name}
        <article class="sample-card">
          <div class="radius-sample" class:round={name === "--radius-full"} style:border-radius={`var(${name})`}></div>
          <code>{name}</code>
          <span class="token-value">{px(values[name])}</span>
          <small>{radiusUsage[name]}</small>
        </article>
      {/each}
    </div>
  </section>
{:else if foundation.id === "elevation"}
  <section class="token-section" aria-label="Elevation scale">
    <div class="section-heading">
      <h3>Shadows</h3>
      <p>Raise only what floats or responds to the pointer. Most surfaces sit flat on a line.</p>
    </div>
    <div class="sample-grid elevation-grid">
      {#each shadowTokens as name}
        <article class="shadow-card" style:box-shadow={`var(${name})`}>
          <code>{name}</code>
          <small>{shadowUsage[name]}</small>
          <span class="token-value">{px(values[name])}</span>
        </article>
      {/each}
    </div>
  </section>
{:else if foundation.id === "motion"}
  <section class="token-section" aria-label="Motion tokens">
    <div class="section-heading">
      <h3>Durations & easing</h3>
      <p>
        Motion confirms a change; it never delays one. Every transition uses <code>var(--ease)</code>.
        {#if reducedMotion}<b>Reduced motion is on, so samples jump to their end state.</b>{/if}
      </p>
    </div>
    <button class="replay" onclick={replay}><Icon name="refresh" size={14} />Replay</button>
    <div class="scale-list">
      {#each durationTokens as name}
        <div class="motion-row">
          <div class="scale-meta">
            <code>{name}</code>
            <span class="token-value">{px(values[name])}</span>
            <small>{durationUsage[name]}</small>
          </div>
          <div class="motion-track">
            <span
              class="motion-dot"
              class:played
              style:transition-duration={reducedMotion ? "0s" : `var(${name})`}
            ></span>
          </div>
          <small class="token-value">{msValue(values[name])} ms</small>
        </div>
      {/each}
    </div>
    {#each easingTokens as name}
      <div class="ease-row">
        <code>{name}</code>
        <span class="token-value">{px(values[name])}</span>
      </div>
    {/each}
  </section>
{:else if foundation.id === "iconography"}
  <section class="token-section" aria-labelledby="brand-mark">
    <div class="section-heading">
      <h3 id="brand-mark">Brand mark</h3>
      <p>
        The yellow tile with a navy C, drawn from <code>--brand-mark-bg</code> and <code>--brand-mark-ink</code>. Use it for
        favicons, avatars of the product, and compact headers; use the wordmark elsewhere.
      </p>
    </div>
    <div class="mark-row">
      {#each ["var(--space-6)", "var(--space-10)", "calc(var(--space-8) * 2)"] as size}
        <BrandMark {size} />
      {/each}
      <span class="mark-on-navy">
        {#each ["var(--space-6)", "var(--space-10)", "calc(var(--space-8) * 2)"] as size}
          <BrandMark {size} />
        {/each}
      </span>
      <button class="mark-link" onclick={() => openComponent("BrandMark")}>
        BrandMark component <Icon name="chevron" size={13} />
      </button>
    </div>
  </section>
  <section class="token-section" aria-label="Icon guidance">
    <div class="section-heading">
      <h3>{iconCatalog.length} icons on one 24px grid</h3>
      <p>Line icons inherit the text color and use a 1.6 stroke. Pair an icon with a label, or give it one.</p>
    </div>
    <div class="icon-sizes">
      {#each [14, 16, 20, 24] as size}
        <span><Icon name="traces" {size} /><small>{size}px</small></span>
      {/each}
      <span class="icon-links">
        <button onclick={() => openComponent("Icon")}>Icon component <Icon name="chevron" size={13} /></button>
        <button onclick={() => openComponent("IconSet")}>IconSet component <Icon name="chevron" size={13} /></button>
      </span>
    </div>
    <label class="icon-toggle"><input type="checkbox" bind:checked={iconSetDark} /> Dark icon set</label>
    <IconSet theme={iconSetDark ? "dark" : "light"} />
  </section>
{/if}

<style>
.brand-rules { display: grid; gap: var(--space-4); margin: 0; }
.brand-rules dt { color: var(--ink); font-weight: var(--font-weight-label); }
.brand-rules dd { margin: var(--space-1) 0 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }

  .color-probe {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }
  .foundation-heading {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-5);
    padding: var(--space-8) 0 var(--space-2);
  }
  .foundation-heading h2 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-display);
    font-size: var(--font-size-page-title);
    line-height: var(--line-height-page-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
    color: var(--ink);
  }
  .foundation-heading p,
  .section-heading p {
    max-width: 640px;
    margin: 0;
    color: var(--muted);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .foundation-tag {
    display: inline-block;
    margin-bottom: var(--space-2);
    padding: 2px var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: var(--surface-sunken);
    color: var(--muted);
    font-size: var(--font-size-meta);
  }
  .theme-preview {
    display: inline-flex;
    gap: var(--segmented-gap);
    padding: var(--segmented-padding);
    border-radius: var(--radius);
    background: var(--segmented-bg);
  }
  .theme-preview button {
    min-height: var(--segmented-item-height);
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  .theme-preview button[aria-pressed="true"] {
    background: var(--segmented-selected-bg);
    color: var(--ink);
    box-shadow: var(--shadow-xs);
  }
  .live-note {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-2) 0 0;
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  .ready-dot {
    width: var(--badge-dot-size);
    height: var(--badge-dot-size);
    border-radius: var(--radius-full);
    background: var(--success);
  }
  code {
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    color: var(--ink);
  }
  .token-section {
    margin-top: var(--space-8);
    padding-top: var(--space-6);
    border-top: 1px solid var(--line);
  }
  .section-heading {
    margin-bottom: var(--space-4);
  }
  .section-heading h3 {
    margin: 0 0 var(--space-1);
    color: var(--ink);
    font-size: var(--font-size-card-title);
    line-height: var(--line-height-card-title);
  }
  .token-value {
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    overflow-wrap: anywhere;
  }
  small {
    color: var(--muted);
    font-size: var(--font-size-meta);
  }

  /* Color */
  .swatch-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
    gap: var(--space-3);
  }
  .swatch {
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .swatch-chip {
    display: grid;
    place-items: end start;
    height: 72px;
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--line);
  }
  .swatch-text {
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--surface);
    font-family: var(--font-display);
    font-size: var(--font-size-title);
    line-height: var(--line-height-title);
    font-weight: var(--display-weight);
  }
  .swatch-meta {
    display: grid;
    gap: 2px;
    padding: var(--space-3);
    font-size: var(--font-size-nested);
  }
  .swatch-meta b {
    color: var(--ink);
    font-weight: var(--font-weight-label);
  }
  .contrast {
    justify-self: start;
    margin-top: var(--space-1);
    padding: 0 6px;
    border-radius: var(--radius-sm);
    background: var(--success-bg);
    color: var(--success);
    font-size: var(--font-size-meta);
  }
  .contrast.fails {
    background: var(--warning-bg);
    color: var(--warning);
  }

  /* Typography */
  .font-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: var(--space-3);
  }
  .font-card,
  .sample-card,
  .shadow-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--card-padding-block) var(--card-padding-inline);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .font-card-head {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  .font-specimen {
    color: var(--ink);
    font-size: var(--font-size-display);
    line-height: var(--line-height-display);
    font-weight: var(--font-weight-label);
  }
  .font-sample {
    margin: 0;
    color: var(--ink);
    font-size: var(--font-size-card-title);
    line-height: var(--line-height-card-title);
  }
  .weights {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-block: 1px solid var(--line);
    color: var(--ink);
    font-size: var(--font-size-title);
  }
  .weights small {
    font-family: var(--font-mono);
  }
  .font-usage {
    flex: 1;
    margin: 0;
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
  }
  .stack {
    color: var(--muted);
  }
  .scale-list {
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .scale-row,
  .motion-row {
    display: grid;
    grid-template-columns: minmax(180px, 220px) minmax(0, 1fr);
    gap: var(--space-5);
    align-items: center;
    padding: var(--space-4) var(--space-5);
  }
  .scale-row + .scale-row,
  .motion-row + .motion-row,
  .bar-row + .bar-row {
    border-top: 1px solid var(--line);
  }
  .scale-meta {
    display: grid;
    gap: 2px;
    font-size: var(--font-size-nested);
  }
  .scale-meta b {
    color: var(--ink);
    font-weight: var(--font-weight-label);
  }
  .scale-sample {
    margin: 0;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  /* Spacing */
  .bar-row {
    display: grid;
    grid-template-columns: 110px 60px minmax(0, 1fr);
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-3) var(--space-5);
  }
  .space-bar {
    height: var(--space-4);
    border-radius: var(--radius-sm);
    background: var(--chart-2);
  }

  /* Radius & elevation */
  .sample-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
    gap: var(--space-4);
  }
  .radius-sample {
    width: 100%;
    height: 72px;
    border: 2px solid var(--site-blue);
    background: var(--selected);
  }
  .radius-sample.round {
    width: 72px;
  }
  .elevation-grid {
    gap: var(--space-6);
    padding: var(--space-6);
    border-radius: var(--radius-lg);
    background: var(--surface-sunken);
  }
  .shadow-card {
    min-height: 120px;
    border-color: transparent;
  }

  /* Motion */
  .replay {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
    padding: 0 var(--button-padding-inline-sm);
    min-height: var(--control-height-sm);
    border: 1px solid var(--button-outline-border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    font-size: var(--font-size-nested);
  }
  .motion-row {
    grid-template-columns: minmax(180px, 220px) minmax(0, 1fr) 64px;
  }
  .motion-track {
    position: relative;
    height: var(--space-6);
    border-radius: var(--radius-sm);
    background: var(--surface-sunken);
  }
  .motion-dot {
    position: absolute;
    top: var(--space-1);
    left: var(--space-1);
    width: var(--space-4);
    height: var(--space-4);
    border-radius: var(--radius-full);
    background: var(--signal);
    box-shadow: 0 0 0 1px var(--line-strong);
    transition-property: left, transform;
    transition-timing-function: var(--ease);
    transition-duration: 0s;
  }
  .motion-dot.played {
    left: calc(100% - var(--space-5));
  }
  .ease-row {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    margin-top: var(--space-3);
  }
  @media (prefers-reduced-motion: reduce) {
    .motion-dot {
      transition: none;
    }
  }

  /* Iconography */
  .icon-sizes {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-6);
    margin-bottom: var(--space-4);
    color: var(--ink);
  }
  .icon-sizes > span {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
  }
  .icon-sizes .icon-links {
    display: flex;
    gap: var(--space-2);
    margin-left: auto;
  }
  .mark-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-6);
  }
  .mark-on-navy {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    padding: var(--space-4) var(--space-6);
    border-radius: var(--radius-lg);
    background: var(--site-blue);
  }
  .mark-link,
  .icon-links button {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: var(--control-height-sm);
    padding: 0 var(--button-padding-inline-sm);
    border: 1px solid var(--button-outline-border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--link);
    font-size: var(--font-size-nested);
  }
  .mark-link {
    margin-left: auto;
  }
  .icon-toggle {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    margin-bottom: var(--space-3);
    color: var(--ink);
    font-size: var(--font-size-nested);
  }
  @media (max-width: 760px) {
    .foundation-heading {
      flex-direction: column;
    }
    .scale-row,
    .motion-row {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-2);
    }
  }
</style>
