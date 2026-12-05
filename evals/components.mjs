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
console.log('Component isolation and static gallery smoke check passed.');
