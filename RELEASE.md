# Release

Use pinned dependencies from the lockfile. Before the first Waterfall registry
release, install the exact reviewed `@corridora/waterfall@0.1.1` candidate in a
disposable build copy. The split handoff provides a local npm registry for the
unpublished candidates. Point the `@corridora` scope at that registry for local
installs. After publication, verify a clean registry-backed `npm ci` before
releasing this package.

Run `npm run check`, `npm run evals`, `npm run build:gallery`, and
`npm pack --dry-run`. Pack the candidate and inspect both the tarball and the
static gallery output. Install the tarball in a fresh Svelte application and
render a component, its styles, and a Waterfall example.

Confirm the first-party source license, third-party notices, package ownership,
and the chosen repository URL before publish. Configure scoped npm trusted
publishing from the release workflow once the repository and publishing author
are set. Publish versioned prereleases before promoting a stable dependency.
Host `dist-gallery/` as a separate static asset bundle. Roll back consumers by
restoring their earlier package versions and lockfiles. Restore the earlier
static bundle for a gallery rollback.
