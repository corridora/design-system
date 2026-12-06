# Corridora design system

Svelte 5 components, semantic tokens, themes, icons, and a local gallery.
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

Use a Node version allowed by `package.json`. Once the versioned Waterfall
dependency is available, run `npm ci`, `npm run check`, and `npm run evals`.
Start the local gallery with `npm run gallery`. Run `npm run build` and
`npm pack` to validate the package. `npm run build:gallery` emits a separate
static gallery in `dist-gallery/` for a static host or a Workers assets
deployment. The gallery runs on synthetic data and has no service bindings.

The split workspace uses the reviewed Waterfall candidate tarball in
`../.artifacts` for local package verification before registry publishing.
See [the release guide](RELEASE.md) for the local install procedure and future
publishing steps.

Corridora-authored source is licensed under the [MIT License](LICENSE).
Third-party licenses and attribution are documented in [NOTICE.md](NOTICE.md).
