# HAR waterfall

`HarWaterfall` wraps the `<waterfall-chart>` component from `@corridora/waterfall`. It keeps
the upstream filters, timing phases, event markers, caret expansion, and inline
header copying, with surface and text colors mapped to the design-system tokens.

The browser icon beside each URL opens an independent request panel. Multiple
panels can remain open for comparison without blocking the waterfall or changing
inline expansion. Each panel has General, Network timing, Request, and Response
tabs. General is selected initially. Request and Response each show their headers
first, followed by their body in the same scrollable tab.
Copy icons beside values copy their displayed text, preserving line breaks and
timing units. Captured text bodies copy their displayed formatting; HTML previews
copy only the visible sanitized text. Missing values and redaction-only placeholders
do not offer copying. Buttons support keyboard activation, show success or retry
feedback, and announce the result without changing focus or opening another panel.
The heading shows the URL path limited to 32 characters. The shared `Tooltip`
shows the full URL on hover or title focus. Drag a panel by its header to move
it independently, or focus its title and use arrow keys (Shift for larger
steps). Desktop panels stay at 500 × 500 pixels across all tabs, with a scrollbar
for overflowing content. At viewport widths of 600 pixels or less, panels fill
the screen and header dragging is disabled. Resizing back to desktop restores a
moved panel's position.
Close a panel with its top-right X or Escape while it has focus.

Panels read the same HAR entries as the expanded rows. HTML responses are
sanitized to basic formatting with all attributes, scripts, styles, and embedded
resources removed. Other response bodies and request bodies render as escaped
text, with JSON formatting when possible. Base64 text responses are decoded;
missing or undecodable bodies show an unavailable state.

```svelte
<script lang="ts">
  import { HarWaterfall, type Har } from '@corridora/design-system';
  let { har }: { har: Har } = $props();
</script>

<HarWaterfall {har} label="Page load requests" />
```

To fetch a HAR document instead, use `<HarWaterfall src="/api/page-load.har" />`.
`har` takes priority when both are supplied. Replace the HAR object or change
`src` to refresh the chart and clear open panels. Removing both shows an empty
state. `class` adds a class to the wrapper, and `label` names its accessible region.

The browser code loads after mounting, so the component is safe to import during
SvelteKit server rendering. It renders a loading message on the server and
creates the interactive chart in the browser.

The design system installs the published `@corridora/waterfall` package from npm
as a runtime dependency. Run `npm ci` in the design-system repository to install
the version pinned in its lockfile. No sibling checkout or separate Waterfall
build is required. The component imports `@corridora/waterfall/waterfall.css`.
