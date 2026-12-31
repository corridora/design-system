# Corridora design system

Svelte 5 components, semantic tokens, themes, icons, and a local gallery.
Typography uses system sans-serif and monospace fonts without font downloads.
Applications own their page compositions, data loading, navigation, and account
actions. Components accept the state and callbacks supplied by the application.

```svelte
<script lang="ts">
  import { Button, Panel, StatusBadge } from '@corridora/design-system';
  import '@corridora/design-system/styles.css';
</script>

<Panel title="Request status">
  <StatusBadge tone="good" label="Captured" />
  <Button onclick={() => console.log('Refresh')}>Refresh</Button>
</Panel>
```

Projects using a custom foundation can import
`@corridora/design-system/tokens.css` instead of the complete stylesheet.
Account menu links and actions are opt-in. Supply an avatar URL directly when
needed.

Form fields accept `hintDisplay="tooltip"` to place help beside the label using
the Tooltip component. Inline help remains the default; field descriptions remain
available to assistive technology and validation errors remain visible.

Metric-card status pills collapse to their colored indicator when the full label
would crowd the metric name, and expand again when space returns. The status tone
stays unchanged. Hover or focus the compact pill to read its full status.
`StatusBadge` also accepts `collapsed` for explicitly constrained placements.

Use a Node version allowed by `package.json`. Run `npm ci`, `npm run check`,
and `npm run evals`. The `@corridora/waterfall` dependency is installed from npm;
no sibling checkout or separate Waterfall build is required.
Start the local gallery with `npm run gallery`. Run `npm run build` and
`npm pack` to validate the package. `npm run build:gallery` emits a separate
static gallery in `dist-gallery/` for a static host or a Workers assets
deployment. The gallery runs on synthetic data and has no service bindings.

See [the release guide](RELEASE.md) for package validation and publishing checks.

## Correlating browser requests and backend spans

Available in `@corridora/design-system` 1.2.0.
Open `/design-system/TelemetryCorrelation/` in the gallery for the
[synthetic checkout template](src/gallery/telemetry-correlation.ts). The table,
browser waterfall and backend trace share a clock starting at navigation.

```svelte
<script lang="ts">
  import { TelemetryCorrelation, type TelemetryJourney } from '@corridora/design-system';
  let { journey }: { journey: TelemetryJourney } = $props();
</script>

<TelemetryCorrelation {journey} title="Checkout journey" />
```

Supply request and span starts in milliseconds relative to navigation. Pass
consecutive phase durations in `timing` and the optional LCP milestone in
`lcpMs`. Set a request’s `record` to `navigation`, `resource` or `client` to
include it in the table. A backend span can use `label` for its chart name and
`showInTable: false` to appear only in the trace.

The first client is selected initially. If there are several, select a client
name in either view to switch traces. The optional `onselect` callback receives
the request. Only full, nonempty trace IDs match. Span parent IDs determine
nesting. Hover or focus a bar for timing details and full IDs.

For a single HAR request, pass `serverSpans` to
[`HarWaterfall`](src/lib/design-system/components/HarWaterfall.md).
Expand a request in `/design-system/HarWaterfall/` to see its collapsible
server trace when the trace and client span IDs match.

## Metric charts and dashboards

`RequestOriginGlobe` displays host-provided request counts with country →
state/province → city drill-down, click-to-zoom, drag/keyboard rotation,
breadcrumbs, location search and a city-level zoom limit. Try
`/design-system/RequestOriginGlobe/` in the gallery.

```svelte
<script lang="ts">
  import { RequestOriginGlobe, type OriginGlobeData } from '@corridora/design-system';
  let { origins }: { origins: OriginGlobeData } = $props();
</script>

<RequestOriginGlobe data={origins} />
```

Supply `locations: { country, region, city, requests }[]`, `total_requests` and
`omitted_requests`. Country identifiers can use ISO codes or known names;
regions accept names or ISO subdivision codes. Reference boundaries and
approximate city centers ship with the package and load as needed. Optional
`loadGeography(signal)` and `loadRegions(country, signal)` callbacks allow host
catalogs, and `onselect(selection)` reports navigation. The component does not
call product APIs or handle authenticated scope. Missing or ambiguous locations
remain counted without invented markers. Run `npm run test:geography` for
geographic and interaction checks; these also run with `npm run evals`.

Open `/design-system/MetricDashboardBuilder/` in the local gallery for the
complete chart-to-dashboard workflow. The example includes four listed synthetic
metrics across three services plus an unlisted formula input, an empty starting
state, and discardable dashboard drafts. Run `npm run test:metrics` for
component interaction and saved-state tests, plus the usual `npm run check`,
`npm run evals`, and `npm run build` checks.

`MetricVisualizationPicker` provides illustrated line, area, bar, stacked-bar,
value, and table choices. `MetricChartBuilder` exposes it beside the basic
aggregation controls, with filters, grouping, axes, trims, and formulas under
Advanced settings. An optional `onaddtodashboard` callback applies the preview
first and hands the host an independent `MetricChartSnapshot`: title, chart
configuration, source label, and resolved time bounds. Failed apply or promotion
callbacks keep the editor available for retry.

`MetricDashboardPanel` renders a chart with optional editing actions.
`MetricDashboardBuilder` composes the chart editor and a responsive two-column
dashboard, with edit, duplicate, half/full width, move earlier/later, remove,
undo removal, and discard controls. The header retains the unsaved-status badge;
Add chart sits immediately before Discard dashboard changes in the footer.
Chart Edit uses shared compact outline styles; panel operations use the
searchable Combobox with keyboard selection.
The action selection resets after use, and unavailable ordering options are
disabled. Dashboards are limited to 12 panels. Saves are
explicit; a rejected save keeps the draft. Without `onsave`, changes remain a
preview. An optional host Save dashboard action appears in the footer when
`onsave` is supplied. The gallery has no browser-save action or storage adapter;
library components do not store dashboard documents.

Adding or editing a widget opens a wide native modal. Its header follows the
widget name; General, Filter, Group & Sort, Trim, Chart Axes, Formula, and Preview
tabs stay pinned below the header while their content scrolls. Each section exposes
its controls directly and retains its draft when switching tabs.
The footer contains Save and Cancel. Save applies the widget to the dashboard
draft, while Cancel or Escape discards that edit and restores focus. The dashboard
save remains a separate action. `MetricChartBuilder` also exposes this editor as
`presentation="modal"`, with `onaddtodashboard` for saving and `oncancel` for
dismissal. `Modal` supports `size="wide"`, `showCloseAction={false}`, and
`dismissible={false}` for this shared layout and pending-save behavior.
Its optional `navigation` snippet renders outside the scrollable wide-modal body.

```svelte
<script lang="ts">
  import { MetricDashboardBuilder, createMetricDashboard } from '@corridora/design-system';
  // dataset and saveDashboard come from the owning application.
  let { dataset, saveDashboard } = $props();
  let dashboard = $state(createMetricDashboard('Service health'));
</script>

<MetricDashboardBuilder {dataset} bind:value={dashboard} onsave={saveDashboard} />
```

The host owns data loading, authorized scope, server validation, and persistent
saves. Key the editor by the authorized project/workspace when changing scope.
Attach the host's authorized scope to saved requests; a source label is not an
authorization contract. Widgets retain their relative time-range preset and last
resolved bounds. The preset rolls forward with the host's loaded query end time.
Legacy widgets without a preset retain fixed bounds and report mismatches.
Use `parseMetricDashboard(serialized, dataset)` to restore bounded presentation
state; unavailable metrics/dimensions and unsupported filters are rejected
instead of dropping saved constraints. Saved definitions contain configuration,
not observations. Existing chart measurement, unit, gap, and truncation semantics
are preserved.

General includes a Time range selector with relative presets from Last 1 minute
through Last 30 days. There are no custom or absolute-date options. The selected
`config.timeRange` scopes filtering, buckets, previews, data tables, exports, and
widget snapshots. `metricChartTimeBounds(dataset, config)` resolves the preset
against `dataset.to`; hosts should fetch the authorized selected window with a
fresh end time for live data. A wider selection than the supplied dataset reports
partial coverage instead of inventing observations. Shared components do not
issue queries. Saved presets and their resolved bounds survive dashboard edits
and restore; unsupported custom-range values are rejected.

The interaction references are [Grafana's panel editor](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/panel-editor-overview/),
[Kibana Lens](https://www.elastic.co/docs/explore-analyze/visualize/lens), and
[Grafana's Prometheus query builder](https://grafana.com/docs/grafana/latest/datasources/prometheus/query-editor/):
visual selection, preview before applying, and return-to-dashboard authoring.
The components use Corridora's existing observation model; they do not execute
PromQL, Elasticsearch queries, or SQL. Production metrics-page integration and
API-backed dashboard storage remain in `app.corridora`.

Computed series have their own `formula.inputs: { metric, alias }[]`, independent
of the plotted `metrics` list. Choose a metric from the supplied catalog or enter
an exact name even when it is absent from that catalog. Aliases are unique,
case-sensitive identifiers (up to 32 letters, digits, or underscores, starting
with a letter or underscore), for example `queued / capacity * 100`. Renaming a
valid alias updates matching identifiers in the expression. **Computed metric
alias** sets the result's legend/table name. Inputs can remain unplotted, and a
chart can contain only the computed result. Existing views without explicit
inputs retain their A/B references.

Use `metricChartDependencies(config)` in the host's apply/load handler to request
both plotted metrics and enabled formula dependencies, enforcing the usual
authorized scope and query limits. Exact-name entry does not fetch data or prove
that the metric exists. The preview uses supplied matching observations, even
when the descriptor is absent from the loaded catalog. Missing inputs and zero
denominators produce gaps with visible missing-input feedback. Counter transforms
still require known cumulative-counter descriptors for every dependency.
Input names and aliases survive chart links, local saves, and dashboard edits.
Try `/design-system/MetricFormulaControls/` for a formula-only example whose
capacity input is absent from the loaded catalog.

The chart's Data table tab keeps the same responsive visualization height,
including on the final page. Rows per page fit the measured header, row height,
and available space; additional buckets are reached with the table pager.
Zoom and pan controls are hidden by default; charts show the full loaded time
range and retain pointer and keyboard value inspection. Hosts can opt in with
`MetricChartPlot`'s `showZoomControls` prop. Switching tabs preserves the table page. Resizing keeps the
current records on a reachable page, and hiding series clamps pagination to the
remaining rows.
Chart and data-table headers match their containing panel header's height,
including its action controls. Standalone previews use the shared panel spacing
tokens. Table pagination adjusts to the resulting header height.

Corridora-authored source is licensed under the [MIT License](LICENSE).
Third-party licenses and attribution are documented in [NOTICE.md](NOTICE.md).

`DestinationHeaders` edits a bindable `rows: DestinationHeaderRow[]` list with
add/remove controls, sensitive-value masking, and Keep/Replace for stored secrets.
Supply the host's `hint`, `label`, `disabled`, and `maxHeaders` as needed. Hosts
own serialization, validation, and storage; `sensitive` masks the input and does
not itself encrypt or persist values. Stored `valueMode: 'keep'` rows should have
an empty `value`; choosing Replace clears the value before editing.

## Saved capture statistics and audit evidence

`CaptureStatistics` accepts authorized observations and optional host callbacks
for measured-step selection and freshly authorized export. `LighthouseAuditDetails`
accepts bounded private rule/node data and a host-owned on-demand load callback.
Both have synthetic gallery examples and require no product API or storage adapter.
The components preserve unavailable values, recorded scope and manual-review limits.
These components are available in the stable `1.1.7` release.
