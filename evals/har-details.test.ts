import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { HarEntry } from '@corridora/waterfall';
import { networkTimings, prettyBody, requestPanelTitle, responseBody, sanitizeResponseHtml } from '../src/lib/design-system/har-details.ts';

test('panel titles use only the path and cap Unicode characters at 32', () => {
  assert.equal(requestPanelTitle('https://example.test/orders?secret=token#fragment'), '/orders');
  assert.equal(requestPanelTitle('https://example.test'), '/');
  const title = requestPanelTitle(`https://example.test/${'long-path-'.repeat(8)}`);
  assert.equal(Array.from(title).length, 32);
  assert.ok(title.endsWith('…'));
  assert.equal(requestPanelTitle('invalid URL'), 'invalid URL');
});

test('HTML responses keep formatting while removing execution, navigation, resources, and style', () => {
  const sanitized = sanitizeResponseHtml(`<h2 id="app">Safe</h2><p onclick="alert(1)">Text</p>
    <script>alert(1)</script><style>body{display:none}</style><iframe srcdoc="bad">bad</iframe>
    <img src="https://example.test/tracker" onerror="alert(1)"><svg onload="alert(1)"><a>bad</a></svg>
    <a href="javascript:alert(1)">Link text</a><form action="https://example.test"><input autofocus></form>`);
  assert.match(sanitized, /<h2>Safe<\/h2><p>Text<\/p>/);
  assert.match(sanitized, /Link text/);
  assert.doesNotMatch(sanitized, /script|style|iframe|img|svg|href|onclick|onerror|onload|form|input|alert|tracker|id=/);
});

test('text response decoding preserves UTF-8 and handles unavailable and malformed bodies', () => {
  const text = '{"message":"café ☕"}';
  const content = { size: 20, mimeType: 'application/json', text: Buffer.from(text).toString('base64'), encoding: 'base64' };
  assert.equal(responseBody(content), text);
  assert.equal(responseBody({ ...content, text: 'invalid?!' }), undefined);
  assert.equal(responseBody({ ...content, text: '/w==' }), undefined);
  assert.equal(responseBody({ size: 0, mimeType: 'text/plain' }), undefined);
  assert.equal(responseBody({ size: 0, mimeType: 'text/plain', text: '' }), '');
  assert.equal(prettyBody(text), '{\n  "message": "café ☕"\n}');
  assert.equal(prettyBody('<script>untrusted</script>'), '<script>untrusted</script>');
});

test('timings retain queueing as a subset, omit unavailable phases, and preserve zero values', () => {
  const entry = { timings: { blocked: 5, _blocked_queueing: 20, dns: -1, connect: NaN, send: 0, wait: 9, receive: 2 } } as HarEntry;
  assert.deepEqual(networkTimings(entry).map(({ label, value }) => ({ label, value })), [
    { label: 'Blocked', value: 5 }, { label: 'Queueing', value: 5 }, { label: 'Stalled', value: 0 },
    { label: 'Send', value: 0 }, { label: 'Wait', value: 9 }, { label: 'Receive', value: 2 },
  ]);
});
