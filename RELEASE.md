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
