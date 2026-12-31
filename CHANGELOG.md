# @corridora/design-system

## 1.2.0

Promote the tested release candidate with no component changes. Use `TelemetryCorrelation` to compare browser and backend timings, or expand a linked HAR request to inspect its server trace.

## 1.2.0-rc.0

- Add `TelemetryCorrelation` to show browser requests, navigation milestones and backend spans on a shared timeline.
- Show a collapsible server trace inside a HAR request when its trace and client span IDs match the supplied spans. Media waterfalls and comparisons support the same links.

## 1.1.7

Promote `1.1.0-rc.6` to stable with no component changes. Highlights since `1.0.3` include

- Metric chart and dashboard editors, computed series, and a request origin globe.
- Capture playback synchronized with HAR waterfalls, runtime charts, and navigation milestones.
- Saved capture statistics and Lighthouse audit details with manual review prompts.

## 1.1.0-rc.6

Add host-fed descriptive capture statistics and bounded private Lighthouse rule evidence, including explicit exclusions, real representative selection and manual-review prompts.

## 1.1.0-rc.5

- Accept a host-provided one-time media cursor seek while retaining local playback controls, for correlated native timing navigation.

## 1.1.0-rc.4

- Add measured navigation milestone jumps and bounded filmstrip rendering with full-range scrolling and keyboard access.
- Reset native recordings on capture changes, handle ended recordings, and keep independent/shared playback clocks aligned.
- Qualify unavailable visual completion without changing RGB-difference-v1 into a WPT metric.

## 1.1.0-rc.2

- Add synchronized media comparison and measured runtime charts with a shared waterfall cursor.
- Show measured visual progress beneath filmstrip frames and distinguish unaligned media.
- Add versioned emulated-phone preset data and bounded capture-diagnostic readers.

## 1.1.0-rc.0

- Add metric visualization selection, chart authoring, and host-managed dashboard components.
- Edit dashboard widgets in a tabbed modal with independent drafts and explicit save and discard actions.
- Support independent computed metric inputs and aliases, including inputs absent from the plotted series.
- Persist relative time-range presets and resolve them against the host's supplied dataset.
- Keep chart tables within their panel height and hide zoom controls by default.
- Add interaction and saved-state tests for metric chart and dashboard authoring.

## 1.0.3

- Keep crowded metric status pills compact without changing their colors.
- Restore full labels when space is available and retain accessible status tooltips.

## 1.0.3-rc.0

- Collapse metric status pills when their labels would crowd the metric name.
- Preserve status colors and expose compact labels through focusable tooltips.
- Restore full status labels when the card has enough space.

## 1.0.2

- Support full-title FeatureSection highlights that continue across wrapped lines.

## 1.0.2-rc.0

- Add FeatureSection title highlights, including full titles that wrap across lines.
- Keep the marketing highlight on each line of long section headings.

## 1.0.1

- Promote superscript checkbox tooltip hints and StatusBadge progress support to stable.
- Correct the Waterfall lockfile integrity so clean registry installs succeed.

## 1.0.1-rc.0

- Render checkbox tooltip hints as superscript help icons beside the label.
- Include the `StatusBadge` progress prop and animation for running and uploading states.

## 0.1.1-rc.0

- Prepare the first registry prerelease with repository metadata and npm provenance.
- Use the versioned `@corridora/waterfall@0.1.3` package for the shared HAR waterfall.
- Include the current panel header tokens, sensitive header editor, and HAR drawer copy controls.

## 0.1.0

Initial source and privately distributed package candidates.
