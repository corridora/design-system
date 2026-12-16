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

Corridora-authored source is licensed under the [MIT License](LICENSE).
Third-party licenses and attribution are documented in [NOTICE.md](NOTICE.md).

`DestinationHeaders` edits a bindable `rows: DestinationHeaderRow[]` list with
add/remove controls, sensitive-value masking, and Keep/Replace for stored secrets.
Supply the host's `hint`, `label`, `disabled`, and `maxHeaders` as needed. Hosts
own serialization, validation, and storage; `sensitive` masks the input and does
not itself encrypt or persist values. Stored `valueMode: 'keep'` rows should have
an empty `value`; choosing Replace clears the value before editing.
