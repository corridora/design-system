import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const root = new URL('../src/lib/', import.meta.url);
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:ts|svelte)$/.test(entry.name)) continue;
  const source = await readFile(`${entry.parentPath}/${entry.name}`, 'utf8');
  assert.doesNotMatch(source, /['"](?:\$app\/|\$env\/|\$lib\/|(?:\.\.\/)+host\/)/, entry.name);
}

const result = spawnSync('npm', ['run', 'build:gallery'], { stdio: 'inherit' });
assert.equal(result.status, 0, 'static gallery build');
const gallery = await readFile(new URL('../dist-gallery/design-system/index.html', import.meta.url), 'utf8');
assert.match(gallery, /Corridora component gallery/);
assert.match(gallery, /Fields and actions/);
assert.doesNotMatch(gallery, /gravatar\.com|auth-api|app\.corridora\.ai/);

// Use the actual library inventory, independently of the gallery registry. Every
// component must be discoverable and have a working, prerendered live example.
let count = 0;
for (const entry of await readdir(new URL('../src/lib/design-system/', import.meta.url), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.svelte')) continue;
  const name = entry.name.replace('.svelte', '');
  assert.ok(gallery.includes(`href="/design-system/${name}/"`), `${name} is listed in the catalog`);
  const preview = await readFile(new URL(`../dist-gallery/design-system/${name}/index.html`, import.meta.url), 'utf8');
  assert.ok(preview.includes(`data-component-preview="${name}"`), `${name} has its own preview`);
  assert.doesNotMatch(preview, /No preview is registered/, `${name} has a registered example`);
  count++;
}
console.log(`Component isolation and gallery coverage passed for ${count} components.`);
