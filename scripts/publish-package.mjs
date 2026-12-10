import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const registry = 'https://registry.npmjs.org';

function execute(args) {
  const result = spawnSync('npm', args, { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}

/** Publish reviewed bytes once; retries must preserve the published integrity. */
export function publishPackage({ run = execute } = {}) {
  const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
  if (name !== '@corridora/design-system') throw new Error('Unexpected package name');
  const directory = mkdtempSync(join(tmpdir(), 'corridora-design-system-publish-'));
  try {
    const pack = run(['pack', '--ignore-scripts', '--json', '--pack-destination', directory]);
    if (pack.status !== 0) throw new Error(`Package packing failed: ${pack.stderr || pack.stdout}`);
    const [candidate] = JSON.parse(pack.stdout);
    if (!candidate?.filename || !candidate.integrity || candidate.name !== name || candidate.version !== version)
      throw new Error('Packed package metadata does not match the release manifest');
    const query = run(['view', `${name}@${version}`, 'dist', '--json', '--registry', registry]);
    const metadata = JSON.parse(query.stdout || '{}');
    if (query.status === 0) {
      if (metadata.integrity !== candidate.integrity)
        throw new Error(`Published ${name}@${version} has different contents; choose a new version`);
      console.log(`${name}@${version} is already published with matching integrity`);
      return;
    }
    if (metadata.error?.code !== 'E404')
      throw new Error(`Cannot check ${name}@${version}: ${query.stderr || query.stdout}`);
    const publication = run([
      'publish', join(directory, candidate.filename), '--access', 'public',
      '--tag', version.includes('-') ? 'next' : 'latest', '--provenance', '--registry', registry,
    ]);
    process.stdout.write(publication.stdout || '');
    process.stderr.write(publication.stderr || '');
    if (publication.status !== 0) throw new Error(`Publishing ${name}@${version} failed`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) publishPackage();
