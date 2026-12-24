import { components } from '../../gallery/catalog';

export const conformance = {
  captureDiagnostics: 'Versioned host-projected visual percentages and four runtime series preserve measured zero, missing alignment, unsupported collectors and bounded samples; gallery observations are explicitly illustrative.',
  comparisonPlayback: 'Shared elapsed-time playback, rate and cursor controls coordinate authorized video, filmstrip and waterfall data. Shorter captures end without stretching; keys reset state and teardown cancels animation. Library components fetch no artifacts.',

  mediaFollowUp: 'Milestones are host-provided measured navigation entries on a known clock. At most 64 filmstrip buttons are mounted; horizontal scrolling, keyboard and shared-time seeking reach the retained frame range. Native recordings are keyed by capture identity and stopped/released on replacement. Illustrative gallery data is separate from actual Chrome/decoder qualification.',
  nativeTimingNavigation: 'Hosts may seed a measured cursor without taking control of local playback. The seed is reapplied when asynchronous frames or capture identity change; hosts clear the seed when leaving the selected timing context. Unknown clock mappings remain document-local.',
  waterfallMedia: 'The collapsed media panel expands above the HAR waterfall, pins inside its scroll area and shows video or the selected recorded frame on the left with a horizontal filmstrip on the right. Shared time controls, keyboard frame selection and playback drive a red HAR cursor using recorded timestamps and known origin offsets. Missing media/alignment remains explicit; the gallery uses illustrative frames without fabricating a recording.',
  requestOriginGlobe: 'The request-origin globe uses synthetic host-provided counts and locally packaged Natural Earth geography, with country, state/province and city selection, keyboard and drag rotation, breadcrumbs, search, explicit missing-location counts and a city-level zoom limit. It has no product API, authenticated scope or visitor coordinates.',
  metricRelativeRanges: 'General offers predefined relative time ranges only, without custom or absolute date inputs. Preview, table, exports, and snapshots use the selected bounds. Relative presets roll with the host-provided data end time and disclose incomplete loaded coverage.',
  metricZoomControls: 'Chart previews and dashboard plots hide zoom and pan controls by default and show the full queried time range, retaining pointer and keyboard value inspection.',
  metricAxisHints: 'Left/right axis minimum and maximum fields show Blank: automatic in label-adjacent tooltips while retaining accessible input descriptions.',
  widgetEditorModal: 'Add/Edit opens a wide native modal named for the widget. General, Filter, Group & Sort, Trim, Chart Axes, Formula, and Preview tabs are pinned below the header and expose their controls directly, retaining draft inputs. Save/Cancel stays fixed in the footer. Saving applies the widget to the dashboard draft; cancellation discards edits and restores trigger focus.',
  dashboardHeaderActions: 'The Dashboard header contains only the unsaved-status indicator. Add chart sits immediately before Discard dashboard changes in the footer. Chart Edit uses shared compact outline styling; panel operations use the shared searchable combobox.',
  dashboardFields: 'Dashboard name and description remain stacked in one column at every viewport width.',
  metricHeaderHeight: 'Chart preview and data-table column headers match the containing panel header height, including action controls and responsive changes; standalone previews use the panel spacing tokens.',
  metricTableHeight: 'Chart and data-table tabs share the same responsive visualization height. Table pages fit the available space, with bounded first/previous/next/last controls and a stable final page height.',
  computedMetrics: 'Computed series have independent metric inputs, exact-name entry beyond the loaded catalog, unique editable aliases, alias-based arithmetic, and saved-state restoration. Missing observations remain explicit gaps; formula-only inputs are not plotted.',
  metricAuthoring: 'Visual chart selection, host-owned applied-chart promotion and dashboard saving, editable dashboard panels, keyboard-accessible ordering and resizing, removal undo, and failed-save recovery. The gallery keeps edits as drafts without browser storage. Library components do not fetch or persist dashboards.',
  metricStatus: 'Metric-card status pills collapse only when the header would overflow or truncate the metric name, retaining their tone and a focusable full-label tooltip; they expand when space returns.',
  requestValueCopy: 'HAR request panels provide keyboard-accessible value copying with live success/error feedback across metadata, timing, headers, parameters and captured body text; unavailable or redacted-only values have no copy action.',
  destinationHeaders: 'Editable and disabled header rows demonstrate add/remove, sensitive masking, and keep/replace stored values with host-owned serialization.',
  fieldHelp: 'Field previews demonstrate label tooltips with accessible descriptions; inline help remains supported.',
  purpose: 'Explore shared components with synthetic examples',
  components: components.map(component => component.name),
} as const;
