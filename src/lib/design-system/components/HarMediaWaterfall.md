# Waterfall with synchronized media

`HarMediaWaterfall` places a collapsible Video and filmstrip panel above the
interactive HAR waterfall. It starts collapsed. Expanded content stays pinned
at the top of the component's bounded request-scroll area, with video on the
left and a horizontally scrolling filmstrip on the right. Without a recording,
the left pane shows the selected recorded frame and Play filmstrip advances
through the actual captured frames.

```svelte
<script lang="ts">
  import { HarMediaWaterfall } from '@corridora/design-system';
  let { har, frames, videoUrl, captureId } = $props();
</script>

<HarMediaWaterfall {har} {frames} videoSrc={videoUrl} captureKey={captureId}/>
```

Frames use `{ src, ms }`, with milliseconds relative to navigation or step start.
Use already-authorized artifact URLs from the host. Video must use the same
time origin, such as the trimmed step recording; passing an untrimmed session
video as a step video would apply the wrong clock. `mediaNote` can describe
alignment uncertainty, unavailable media or illustrative fixtures.

Frame selection, keyboard Left/Right/Home/End, the time slider, filmstrip
scrolling while paused, native video seeking and playback share one time cursor.
The red waterfall marker uses the first request's `_stepStartOffsetMs` when
available, otherwise its offset from the matching HAR page start. If neither
is known, media controls remain usable and the missing alignment is stated;
the marker stays hidden. It is also hidden outside the HAR's measured interval.
Frame selection holds the last recorded frame at or before the cursor. It
does not interpolate or create frames before the first sample.

Collapsing pauses playback and hides the marker. Replacing frames, the recording
or `captureKey` resets playback and selection. Missing frames, failed video,
empty media and missing HAR retain explicit states. A calibrated step's full
session offset is not added again to an already trimmed recording.

`HarWaterfall` also accepts optional `cursorMs`, `timeOffsetMs` and
`ontimeselect` props for host-controlled synchronization. `timeOffsetMs` is the
first request's offset from the media origin; null disables alignment. Clicking
the waterfall ruler calls `ontimeselect` without changing request-row selection.
The published waterfall's existing hover scrubber and request panels remain
available independently of the red playback marker.

The gallery uses synthetic HAR entries and illustrative frames. Interaction
tests cover time origins, frame selection, video seeking, collapse/reset and
unavailable media; the gallery alone does not prove actual capture alignment.

Optional frame `completeness` values show measured visual-progress percentages.
They must come from a versioned capture processor, not elapsed-time arithmetic.
`telemetry` and `originEpochMs` display the four runtime charts on this capture's
clock. The host must validate both artifacts before passing them.

For shared playback, set `controlled`, `cursorMs`, `playbackActive`,
`playbackSpeed` and `ontimechange`, or use `HarMediaComparison`. Controlled
recordings are muted, defer their clock to the shared player and retain explicit
ended states. Independent video controls are hidden in this mode.
