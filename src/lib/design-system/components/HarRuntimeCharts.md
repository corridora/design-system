# Waterfall runtime charts

`HarRuntimeCharts` renders host-authorized version 1 or 2 `BrowserTelemetry` on a
capture's elapsed timeline. Supply the capture's wall-clock `originEpochMs`,
`durationMs`, optional `cursorMs` and `ontimechange`. Unknown clock alignment
shows an unavailable state. The host remains responsible for artifact access
and projecting only the documented bounded numeric schema.

CPU is page-main-thread utilization derived from thread-clock task counters;
main-thread busy time uses wall-clock task counters. Neither measures all browser
processes or a physical device. Bandwidth uses encoded received data events,
not HAR completion sizes or a configured connection rate. Long tasks use the
50 ms main-document observation threshold and are not INP or TBT.

The chart controls support clicking, Left/Right and Home/End seeking. Sampling,
clock uncertainty, partial coverage, dropped records and unsupported collectors
stay explicit. Gaps are not drawn as fabricated zero measurements. The gallery
uses synthetic samples; it does not establish browser collector support.

Version 2 adds collapsed heap/DOM/listener and script/layout/style charts,
capture-environment provenance and runner-boundary snapshots. Gauges are never
converted to rates; duration categories may overlap. Segment changes and explicit
gaps break paths. Native target counters do not provide worker, separate subframe
or whole-browser process attribution. Unsupported engine counters stay unavailable.

The pure `readBrowserTelemetry` projection validates both versions, caps records
and bytes, verifies segment/sample references and reconstructs only allowed fields.
It omits raw user-agent/platform and host identity even in shared fixtures. The
product must still authorize artifacts before projection; parsing is not access
control. Sample query counts describe batches, whose parallel protocol requests
contribute elapsed wall time. That time is not subtracted from capture metrics.
