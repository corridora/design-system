import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { publishPackage } from './publish-package.mjs';

const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const candidate = { name, version, filename: 'candidate.tgz', integrity: 'sha512-reviewed' };
const packed = { status: 0, stdout: JSON.stringify([candidate]), stderr: '' };
const missing = { status: 1, stdout: JSON.stringify({ error: { code: 'E404' } }), stderr: '' };

test('publishes a missing prerelease under next with provenance', () => {
  const calls = [];
  publishPackage({ run(args) {
    calls.push(args);
    if (args[0] === 'pack') return packed;
    if (args[0] === 'view') return missing;
    return { status: 0, stdout: '', stderr: '' };
  } });
  assert.equal(calls.length, 3);
  const publish = calls[2];
  assert.equal(publish[0], 'publish');
  assert.equal(publish[publish.indexOf('--tag') + 1], version.includes('-') ? 'next' : 'latest');
  assert.ok(publish.includes('--provenance'));
});

test('retries skip an existing version only when its bytes match', () => {
  const calls = [];
  publishPackage({ run(args) {
    calls.push(args);
    return args[0] === 'pack' ? packed : { status: 0, stdout: JSON.stringify({ integrity: candidate.integrity }) };
  } });
  assert.deepEqual(calls.map(args => args[0]), ['pack', 'view']);
});

test('different published bytes require a new version', () => {
  const calls = [];
  assert.throws(() => publishPackage({ run(args) {
    calls.push(args);
    return args[0] === 'pack' ? packed : { status: 0, stdout: JSON.stringify({ integrity: 'sha512-other' }) };
  } }), /different contents/);
  assert.deepEqual(calls.map(args => args[0]), ['pack', 'view']);
});

test('registry authorization and availability errors never trigger publication', () => {
  const calls = [];
  assert.throws(() => publishPackage({ run(args) {
    calls.push(args);
    return args[0] === 'pack' ? packed : { status: 1, stdout: JSON.stringify({ error: { code: 'E401' } }), stderr: 'Unauthorized' };
  } }), /Cannot check/);
  assert.deepEqual(calls.map(args => args[0]), ['pack', 'view']);
});

test('a failed publication stops the release', () => {
  assert.throws(() => publishPackage({ run(args) {
    if (args[0] === 'pack') return packed;
    if (args[0] === 'view') return missing;
    return { status: 1, stdout: '', stderr: '' };
  } }), /Publishing .* failed/);
});
