# Release

Use pinned dependencies from the lockfile. Before the first Waterfall registry
release, seed the npm integrity cache with the exact reviewed candidate.

```sh
npm cache add ../.artifacts/corridora-waterfall-0.1.1.tgz
npm ci --prefer-offline
```

After Waterfall is published, verify a clean registry-backed `npm ci` before
releasing this package.

Run `npm run check`, `npm run evals`, `npm run build:gallery`, and
`npm pack --dry-run`. Pack the candidate and inspect both the tarball and the
static gallery output. Install the tarball in a fresh Svelte application and
render a component, its styles, and a Waterfall example.

Check that the package includes the MIT license and third-party notices.
Confirm package ownership and the repository URL before publishing. Configure
scoped npm trusted publishing from the release workflow once the repository and
publishing author are set. Publish versioned prereleases before promoting a stable dependency.
Host `dist-gallery/` as a separate static asset bundle. Roll back consumers by
restoring their earlier package versions and lockfiles. Restore the earlier
static bundle for a gallery rollback.
