# Release

Use a Node version supported by `package.json` and install pinned dependencies
from the lockfile with `npm ci`.

Run `npm run check`, `npm run evals`, `npm run build:gallery`, and
`npm pack --dry-run`. Inspect the package tarball and static gallery output.
Install the candidate tarball in a fresh Svelte application and render a
component, its styles, and a Waterfall example.

Check that the package includes the MIT license and third-party notices.
Verify package ownership and the repository URL. Configure npm trusted publishing
for the release workflow and publish a prerelease before promoting a stable
version. Follow the npm and hosting provider documentation for your installation.

The release preparation branch is `changeset-release/main`. Merge its reviewed
version, changelog, manifest and lockfile updates into `main` to run
`.github/workflows/release.yml`; the workflow can also be rerun manually on
`main`. Prerelease versions publish under the `next` tag. After validating that
registry prerelease in consumers, prepare a separate stable version update;
stable versions publish under `latest`.

Publish `@corridora/waterfall@0.1.3` before this prerelease so the clean registry
install used by the workflow can resolve its dependency. Use the published
tarball URL and integrity in the lockfile. Local candidate builds may seed npm's
cache with the exact reviewed Waterfall archive before running `npm ci`.

Configure npm's GitHub Actions trusted publisher for the `corridora/design-system`
repository and workflow filename `release.yml`, with direct `npm publish`
allowed. The workflow uses a GitHub-hosted runner, Node 24, npm 11, and
`id-token: write`; no publishing token is stored in the workflow. Keep
`repository.url` aligned with this GitHub repository for provenance.

If the package does not yet exist in the registry, its initial publication must
be authenticated by an npm organization maintainer before the existing package's
trusted publisher can be configured. A local `npm whoami` result does not verify
the Actions trusted publisher. Keep first-publication credentials outside Git,
then configure and validate trusted publishing through the workflow. The
prerelease version remains unchanged only when retrying the same reviewed bytes;
new package contents require a new version.

`npm run test:release` checks the publisher's missing-version, identical-retry,
changed-content, registry-error and failed-publication paths without contacting
npm. `npm run release` packs the already built library, skips an existing version
only when its published integrity matches, and otherwise publishes through the
workflow's OIDC identity. It refuses to reuse a version for different bytes.
