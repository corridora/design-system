# HAR waterfall

`HarWaterfall` wraps the `<waterfall-chart>` component from Telescope. It keeps
the upstream filters, timing phases, event markers, inline details, drawer, and
header copying, with surface and text colors mapped to dash-v12 theme tokens.

```svelte
<script lang="ts">
  import { HarWaterfall, type Har } from '@corridora/design-system';
  let { har }: { har: Har } = $props();
</script>

<HarWaterfall {har} label="Page load requests" />
```

To fetch a HAR document instead, use `<HarWaterfall src="/api/page-load.har" />`.
`har` takes priority when both are supplied. Replace the HAR object or change
`src` to refresh the chart. Removing both shows an empty state. `class` adds a
class to the wrapper, and `label` names its accessible region.

The browser code loads after mounting, so the component is safe to import during
SvelteKit server rendering. It renders a loading message on the server and
creates the interactive chart in the browser.

The dependency uses `file:../../../../telescope/packages/waterfall`, pointing to
the sibling Telescope checkout requested for this integration. Before installing
dash-v12 on a fresh checkout, run `npm install` and
`npm run build -w packages/waterfall` from the Telescope repository. Rebuild that
package after changing its source. The component imports its own chart CSS.
