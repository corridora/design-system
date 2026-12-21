<script lang="ts">
import { onMount } from "svelte";
import {
  geoOrthographic,
  geoPath,
  geoGraticule10,
  geoContains,
  geoDistance,
  geoCentroid,
} from "d3-geo";
import {
  originAreas,
  clampGlobeZoom,
  CITY_ZOOM,
  type Area,
  type CityCenter,
  type OriginArea,
  type OriginGlobeData,
  type OriginMap,
} from "../origin-geography";

import { loadOriginGeography, loadOriginRegions } from "../origin-geography-data";
let {
  data,
  loadGeography = loadOriginGeography,
  loadRegions = loadOriginRegions,
  onselect,
}: {
  data: OriginGlobeData;
  loadGeography?: (signal?: AbortSignal) => Promise<OriginMap>;
  loadRegions?: (country: string, signal?: AbortSignal) => Promise<Area[]>;
  onselect?: (selection: readonly OriginArea[]) => void;
} = $props();
const width = 760,
  height = 480,
  radius = 220;
let countries = $state<Area[]>([]);
let cities = $state<CityCenter[]>([]);
let regions = $state<Area[]>([]);
let selection = $state<OriginArea[]>([]);
let rotation = $state<[number, number]>([-15, -20]);
let zoom = $state(1);
let loading = $state(true);
let mapError = $state("");
let regionError = $state("");
let regionsLoading = $state(false);
let search = $state("");
let listPage = $state(0);
let dragging = $state(false);
let drag: { x: number; y: number; rotation: [number, number]; moved: boolean } | null = null;
let suppressClick = false;
const graticule = geoGraticule10();
const projection = $derived(
  geoOrthographic()
    .rotate([...rotation, 0])
    .scale(radius * zoom)
    .translate([width / 2, height / 2])
    .clipExtent([
      [0, 0],
      [width, height],
    ])
    .precision(0.6),
);
const path = $derived(geoPath(projection));
const areas = $derived(
  originAreas(data.locations, countries, cities, regions, selection).filter(
    (area) => selection.at(-1)?.level !== "city" || area.id === selection.at(-1)?.id,
  ),
);
const worldAreas = $derived(originAreas(data.locations, countries, [], [], []));
const countryRequests = $derived(new Map(worldAreas.map((area) => [area.country, area.requests])));
const filtered = $derived(
  areas.filter((area) => area.name.toLowerCase().includes(search.toLowerCase())),
);
const selected = $derived(selection.at(-1));
const selectedCountry = $derived(selection[0]?.country);
const selectionTotal = $derived(selected?.requests ?? data.total_requests);
const maxRequests = $derived(Math.max(1, ...areas.map((area) => area.requests)));
const visibleMarkers = $derived(
  areas.flatMap((area) => {
    if (!area.center || geoDistance(area.center, [-rotation[0], -rotation[1]]) >= Math.PI / 2)
      return [];
    const point = projection(area.center);
    if (!point || point[0] < 0 || point[0] > width || point[1] < 0 || point[1] > height) return [];
    return [{ area, x: point[0], y: point[1] }];
  }),
);

async function loadMap(signal?: AbortSignal) {
  loading = true;
  mapError = "";
  try {
    const result = await loadGeography(signal);
    if (signal?.aborted) return;
    countries = result.countries;
    cities = result.cities;
    if (!selection.length) focus();
  } catch {
    if (!signal?.aborted) mapError = "Map unavailable. Request counts are still shown below.";
  } finally {
    if (!signal?.aborted) loading = false;
  }
}
onMount(() => {
  const controller = new AbortController();
  void loadMap(controller.signal);
  return () => controller.abort();
});
let regionRetry = $state(0);
$effect(() => {
  const country = selectedCountry;
  void regionRetry;
  regions = [];
  regionError = "";
  if (!country || !/^[A-Z]{2,3}$/.test(country)) {
    regionsLoading = false;
    return;
  }
  const controller = new AbortController();
  regionsLoading = true;
  void (async () => {
    try {
      const result = await loadRegions(country, controller.signal);
      if (!controller.signal.aborted) regions = result;
    } catch {
      if (!controller.signal.aborted)
        regionError =
          "State and province boundaries unavailable. Recorded locations remain in the list.";
    } finally {
      if (!controller.signal.aborted) regionsLoading = false;
    }
  })();
  return () => controller.abort();
});

function focus(area?: OriginArea) {
  if (!area) {
    const center = worldAreas.find((item) => item.center)?.center;
    rotation = center ? [-center[0], -center[1]] : [-15, -20];
    zoom = 1;
    return;
  }
  if (!area.center) return;
  rotation = [-area.center[0], -area.center[1]];
  if (area.level === "city") {
    zoom = CITY_ZOOM;
    return;
  }
  if (area.feature) {
    const fitted = geoOrthographic()
      .rotate([...rotation, 0])
      .scale(radius)
      .translate([width / 2, height / 2]);
    const bounds = geoPath(fitted).bounds(area.feature);
    zoom = clampGlobeZoom(
      Math.min(
        (width - 100) / (bounds[1][0] - bounds[0][0]),
        (height - 90) / (bounds[1][1] - bounds[0][1]),
      ),
    );
  }
}
function select(area: OriginArea) {
  if (area.level === "country") selection = [area];
  else if (area.level === "region") selection = [selection[0], area];
  else selection = [...selection.filter((item) => item.level !== "city"), area];
  search = "";
  listPage = 0;
  focus(area);
  onselect?.(selection);
}
function backTo(index: number) {
  selection = selection.slice(0, index + 1);
  search = "";
  listPage = 0;
  focus(selection.at(-1));
  onselect?.(selection);
}
function selectFeature(feature: Area, level: "country" | "region") {
  const country = level === "country" ? feature.properties.code : selectedCountry!;
  const id = JSON.stringify(level === "country" ? [country] : [country, feature.properties.code]);
  const known = (level === "country" ? worldAreas : areas).find((area) => area.id === id);
  select(
    known ?? {
      id,
      level,
      name: feature.properties.name,
      country,
      region: level === "region" ? feature.properties.code : "",
      city: "",
      requests: 0,
      feature,
      center: geoCentroid(feature),
    },
  );
}
function position(event: MouseEvent | PointerEvent): [number, number] {
  const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
  return [
    ((event.clientX - rect.left) * width) / rect.width,
    ((event.clientY - rect.top) * height) / rect.height,
  ];
}
function mapClick(event: MouseEvent) {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  const point = position(event);
  const marker = visibleMarkers.find(({ x, y }) => Math.hypot(point[0] - x, point[1] - y) < 15);
  if (marker) {
    select(marker.area);
    return;
  }
  const coordinate = projection.invert?.(point);
  if (!coordinate || !coordinate.every(Number.isFinite)) return;
  if (zoom === 1 && Math.hypot(point[0] - width / 2, point[1] - height / 2) > radius) return;
  const region = selectedCountry && regions.find((area) => geoContains(area, coordinate));
  if (region) {
    selectFeature(region, "region");
    return;
  }
  const country = countries.find((area) => geoContains(area, coordinate));
  if (country) selectFeature(country, "country");
}
function pointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  drag = { x: event.clientX, y: event.clientY, rotation: [...rotation], moved: false };
  (event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId);
}
function pointerMove(event: PointerEvent) {
  if (!drag) return;
  const dx = event.clientX - drag.x,
    dy = event.clientY - drag.y;
  if (Math.hypot(dx, dy) > 4) {
    drag.moved = true;
    dragging = true;
  }
  if (drag.moved)
    rotation = [
      drag.rotation[0] + (dx * 0.3) / zoom,
      Math.max(-89, Math.min(89, drag.rotation[1] - (dy * 0.3) / zoom)),
    ];
}
function pointerUp() {
  suppressClick = drag?.moved ?? false;
  drag = null;
  dragging = false;
}
function keydown(event: KeyboardEvent) {
  const step = 15 / zoom;
  const actions: Record<string, () => void> = {
    ArrowLeft: () => (rotation = [rotation[0] - step, rotation[1]]),
    ArrowRight: () => (rotation = [rotation[0] + step, rotation[1]]),
    ArrowUp: () => (rotation = [rotation[0], Math.min(89, rotation[1] + step)]),
    ArrowDown: () => (rotation = [rotation[0], Math.max(-89, rotation[1] - step)]),
    "+": () => (zoom = clampGlobeZoom(zoom * 2)),
    "=": () => (zoom = clampGlobeZoom(zoom * 2)),
    "-": () => (zoom = clampGlobeZoom(zoom / 2)),
    Home: () => backTo(-1),
  };
  if (actions[event.key]) {
    event.preventDefault();
    actions[event.key]();
  }
}
</script>

<div class="origins">
  <nav class="breadcrumbs" aria-label="Request origin selection">
    <button
      type="button"
      onclick={() => backTo(-1)}
      aria-current={!selected ? "location" : undefined}
    >
      World
    </button>
    {#each selection as area, i (area.id)}
      <span aria-hidden="true">/</span>
      <button
        type="button"
        onclick={() => backTo(i)}
        aria-current={i === selection.length - 1 ? "location" : undefined}
      >
        {area.name}
      </button>
    {/each}
  </nav>
  <div class="geography-layout">
    <div class="map-column">
      <div class="map-controls" aria-label="Globe controls">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onclick={() => (zoom = clampGlobeZoom(zoom / 2))}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= CITY_ZOOM}
          onclick={() => (zoom = clampGlobeZoom(zoom * 2))}
        >
          +
        </button>
        <button type="button" onclick={() => backTo(-1)}>Reset globe</button>
        <span
          >{zoom >= CITY_ZOOM
            ? "City level · maximum zoom"
            : `${zoom.toFixed(zoom < 10 ? 1 : 0)}×`}</span
        >
      </div>
      {#if loading}
        <p role="status">Loading globe…</p>
      {/if}
      {#if mapError}
        <p role="status">
          {mapError} <button type="button" onclick={() => loadMap()}>Retry map</button>
        </p>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (The globe is a custom keyboard-operable map with an application role and equivalent location buttons.) -->
      <svg
        viewBox={`0 0 ${width} ${height}`}
        class:dragging
        tabindex="0"
        role="application"
        aria-roledescription="interactive globe"
        aria-label="Request origin globe. Drag or use arrow keys to rotate. Click an area to zoom. Use plus and minus to zoom, or Home to reset."
        onclick={mapClick}
        onkeydown={keydown}
        onpointerdown={pointerDown}
        onpointermove={pointerMove}
        onpointerup={pointerUp}
        onpointercancel={pointerUp}
      >
        <path class="ocean" d={path({ type: "Sphere" }) ?? ""} />
        <path class="graticule" d={path(graticule) ?? ""} />
        {#each countries as country (country.properties.code)}
          <path
            class="land"
            class:has-requests={(countryRequests.get(country.properties.code) ?? 0) > 0}
            class:chosen={country.properties.code === selectedCountry}
            d={path(country) ?? ""}
          >
            <title>
              {country.properties.name}:
              {(countryRequests.get(country.properties.code) ?? 0).toLocaleString("en")}
              requests
            </title>
          </path>
        {/each}
        {#if selectedCountry}
          {#each regions as region (region.properties.code)}
            <path
              class="region"
              class:chosen={region.properties.code ===
                selection.find((area) => area.level === "region")?.region}
              d={path(region) ?? ""}
            >
              <title>{region.properties.name}</title>
            </path>
          {/each}
        {/if}
        {#each visibleMarkers as marker (marker.area.id)}
          <circle
            class="request-marker"
            cx={marker.x}
            cy={marker.y}
            r={4 + 9 * Math.sqrt(marker.area.requests / maxRequests)}
          >
            <title>
              {marker.area.name}: {marker.area.requests.toLocaleString("en")} requests. Click to
              zoom.
            </title>
          </circle>
          {#if zoom > 2 || marker.area.level === "city"}
            <text class="place-label" x={marker.x + 15} y={marker.y + 4}>{marker.area.name}</text>
          {/if}
        {/each}
      </svg>
      <p class="hint">
        Click an area or location to zoom. Drag to rotate. Zoom stops at city level.
      </p>
      <p class="legend">
        <span aria-hidden="true">●</span>
        Marker size shows request volume · Approximate city centers ·
        <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer"
          >Natural Earth</a
        >
      </p>
    </div>
    <section class="location-list" aria-label="Request origin locations">
      <div class="selection-summary" aria-live="polite">
        <strong>{selected?.name ?? "Worldwide"}</strong>
        <span>{selectionTotal.toLocaleString("en")} requests</span>
      </div>
      {#if regionsLoading}
        <p role="status">Loading states and provinces…</p>
      {/if}
      {#if regionError}
        <p role="status">
          {regionError}
          <button type="button" onclick={() => regionRetry++}>Retry boundaries</button>
        </p>
      {/if}
      <label class="search"
        >Find a location<input
          type="search"
          bind:value={search}
          oninput={() => (listPage = 0)}
          placeholder="Country, state, or city"
        ></label
      >
      <div class="list-heading"><span>Location</span><span>Requests</span></div>
      <ul>
        {#each filtered.slice(listPage * 12, (listPage + 1) * 12) as area (area.id)}
          <li>
            <button
              type="button"
              class:active={selected?.id === area.id}
              onclick={() => select(area)}
              disabled={!area.country || (!area.center && area.level === "city")}
              aria-label={`${area.name}, ${area.requests.toLocaleString("en")} requests${area.center ? ", zoom to location" : ""}`}
            >
              <span
                >{area.name}<small
                  >{area.level === "region"
                    ? "State / province"
                    : area.level === "city"
                      ? area.center
                        ? "City"
                        : "City location unavailable"
                      : area.center
                        ? "Country"
                        : "Country location unavailable"}</small
                ></span
              >
              <span
                >{area.requests.toLocaleString("en")}<small
                  >{selectionTotal
                    ? ((100 * area.requests) / selectionTotal).toFixed(1)
                    : "0"}%</small
                ></span
              >
            </button>
          </li>
        {:else}
          <li class="empty">
            {search ? "No matching locations." : "No captured requests in this area."}
          </li>
        {/each}
      </ul>
      {#if filtered.length > 12}
        <div class="pagination">
          <button type="button" disabled={listPage === 0} onclick={() => listPage--}>
            Previous
          </button>
          <span>{listPage + 1} / {Math.ceil(filtered.length / 12)}</span>
          <button
            type="button"
            disabled={(listPage + 1) * 12 >= filtered.length}
            onclick={() => listPage++}
          >
            Next
          </button>
        </div>
      {/if}
      {#if data.omitted_requests}
        <p class="hint">
          {data.omitted_requests.toLocaleString("en")}
          additional requests are outside the top 10,000 location groups.
        </p>
      {/if}
      <p class="hint">
        Requests without a known location stay in the counts. No street or device coordinates are
        displayed.
      </p>
    </section>
  </div>
</div>

<style>
.origins {
  display: grid;
  gap: 16px;
}
.breadcrumbs,
.map-controls,
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
button,
input {
  font: inherit;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 4px;
}
button {
  cursor: pointer;
  padding: 6px 10px;
}
button:hover,
button[aria-current="location"],
button.active {
  background: var(--info-bg);
}
button:focus-visible,
input:focus-visible,
svg:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
button:disabled {
  cursor: default;
  color: var(--muted);
}
.geography-layout {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
  gap: 24px;
}
.map-column {
  min-width: 0;
}
.map-controls span,
.hint,
.legend {
  font-size: var(--font-size-ui);
  color: var(--muted);
}
svg {
  display: block;
  width: 100%;
  aspect-ratio: 19 / 12;
  cursor: grab;
  touch-action: none;
}
svg.dragging {
  cursor: grabbing;
}
.ocean {
  fill: var(--info-bg);
  stroke: var(--line);
}
.graticule {
  fill: none;
  stroke: var(--line);
  stroke-width: 0.5;
}
.land {
  fill: var(--surface);
  stroke: var(--muted);
  stroke-width: 0.55;
}
.land.has-requests {
  fill: var(--info-bg);
}
.land.chosen {
  fill: var(--surface-hover, var(--info-bg));
  stroke: var(--accent);
  stroke-width: 1.2;
}
.region {
  fill: transparent;
  stroke: var(--muted);
  stroke-width: 0.6;
}
.region.chosen {
  fill: var(--info-bg);
  stroke: var(--accent);
  stroke-width: 1.3;
}
.request-marker {
  fill: var(--accent);
  stroke: var(--surface);
  stroke-width: 1.5;
  opacity: 0.85;
  cursor: pointer;
}
.place-label {
  fill: var(--ink);
  font: 12px sans-serif;
  paint-order: stroke;
  stroke: var(--surface);
  stroke-width: 3px;
  pointer-events: none;
}
.hint,
.legend {
  margin: 8px 0 0;
  line-height: 1.5;
}
.legend span {
  color: var(--accent);
}
.legend a {
  color: inherit;
}
.location-list {
  min-width: 0;
  border-left: 1px solid var(--line);
  padding-left: 20px;
}
.selection-summary {
  display: grid;
  gap: 4px;
  margin-bottom: 16px;
}
.selection-summary strong {
  font-size: var(--font-size-lg, 18px);
}
.selection-summary span,
small {
  color: var(--muted);
}
.search {
  display: grid;
  gap: 6px;
  font-size: var(--font-size-ui);
}
.search input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
}
.list-heading {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
  font-size: var(--font-size-ui);
  padding: 12px 0 8px;
}
ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
li {
  border-top: 1px solid var(--line);
}
li button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  border: 0;
  border-radius: 0;
  padding: 9px 4px;
  background: transparent;
}
li button > span:last-child {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
small {
  display: block;
  font-size: var(--font-size-ui);
  margin-top: 3px;
}
.empty {
  padding: 16px 0;
  color: var(--muted);
}
.pagination {
  justify-content: space-between;
  margin-top: 12px;
}
@media (max-width: 900px) {
  .geography-layout {
    grid-template-columns: 1fr;
  }
  .location-list {
    border-left: 0;
    border-top: 1px solid var(--line);
    padding: 16px 0 0;
  }
}
</style>
