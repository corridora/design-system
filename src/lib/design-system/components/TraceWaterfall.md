# Trace waterfall

`TraceWaterfall` adapts Telescope's `@corridora/waterfall` presentation to
OpenTelemetry spans. It imports the existing vendored waterfall stylesheet and
uses its `wf-*` grid, ruler, overlays, scrubber, row controls, and `wb` bar styles.
Svelte owns the span rows and disclosures; span data retains its original shape.

Pass `spans` to display a trace. When filtering, pass the complete trace as
`referenceSpans` to preserve the time domain and parent depth. `traceId` optionally
restricts both sets to a single trace. Missing parents, cycles, negative offsets,
zero durations, and unavailable timings use the existing trace layout helper.

The chevron, span name, and timeline are keyboard-accessible controls that expand
attributes inline and call `onSelect` with the span. `selectedSpanId` highlights
the selected span. The header control shows service, status, and duration columns;
hovering the timeline shows a shared time scrubber. Bars use stable service colours,
with warning and error statuses overriding the colour. Status text remains in the
optional columns and each timeline control's accessible label.

`compact` reduces row and bar height. `loading`, `error`, and an empty `spans` array
render explicit states. Horizontal scrolling keeps the ruler aligned with rows on
narrow screens. No network phases, HTTP statuses, or HAR entries are synthesized.
