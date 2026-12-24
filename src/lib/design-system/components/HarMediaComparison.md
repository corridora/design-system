# Synchronized capture comparison

`HarMediaComparison` accepts host-authorized `HarComparisonCapture[]`: labels,
identity keys, HARs, timestamped frames, aligned recording URLs, durations and
optional runtime samples. It performs no requests and contains no product
permission or scheduling policy.

A shared elapsed clock controls playback, rate, seeking and both waterfall
cursors. Clicking a frame or chart updates that clock. Shorter captures display
an ended state and hold their final recorded frame without stretching time.
Capture-key changes reset playback; unmount cancels animation. Hosts must include
view/step identity in the key and supply media trimmed to that step's origin.
Unknown HAR alignment disables its marker rather than guessing.

Keyboard range controls and mobile stacking retain both sides' labels and
unavailable states. Synchronized saved-run viewing does not create a controlled
A/B experiment or statistical confidence. The gallery uses illustrative data
with differing durations and no external bindings.


Each capture may supply measured `milestones`. Selecting a milestone updates the
shared elapsed clock without converting the other capture's timestamps. A
recording is replaced with its capture identity; ended/error states leave
captured frame inspection available. Representative-run selection and statistical
aggregation belong to host-defined cohorts, not this playback component.
