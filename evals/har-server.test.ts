import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import HarWaterfall from '../src/lib/design-system/components/HarWaterfall.svelte';
import { harServerTraces } from '../src/lib/design-system/har-server';
import { waterfallExample as har } from '../src/gallery/har-waterfall';
import { checkoutJourney } from '../src/gallery/telemetry-correlation';

afterEach(cleanup);

const serverSpans = checkoutJourney.spans;
const [server] = serverSpans;
const secondClient = '33445566778899aa';
const otherServer = { ...server, id: '2030405060708090', parentId: secondClient, name: 'Other server', label: 'Other server', kind: 'SERVER' };
const secondTraceparent = `00-${server.traceId}-${secondClient}-01`;

it('keeps requests in the same trace separate and includes only descendants of the matching server', () => {
  const otherEntry = { ...har.log.entries[1], request: { ...har.log.entries[1].request,
    headers: [{ name: 'TraceParent', value: secondTraceparent }] } };
  const capture = { log: { ...har.log, entries: [har.log.entries[0], otherEntry] } };
  const linked = harServerTraces(capture, [...serverSpans, otherServer,
    { ...server, traceId: 'f'.repeat(32) }, { ...server, kind: 'internal', id: 'a'.repeat(16) },
    { ...otherServer, kind: 'db', id: 'b'.repeat(16), parentId: 'c'.repeat(16) }]);
  expect(linked.get(0)).toEqual(serverSpans);
  expect(linked.get(1)).toEqual([otherServer]);
  expect(harServerTraces(capture, serverSpans.slice(1)).size).toBe(0);
  expect(harServerTraces(capture, serverSpans, () => ({ traceId: server.traceId!, spanId: server.parentId! })).size).toBe(0);
});

it('puts the expanded server trace above request details and collapses it independently', async () => {
  const { container } = render(HarWaterfall, { har, serverSpans });
  const expand = await screen.findByRole('button', { name: 'Expand resource #1' });
  await fireEvent.click(expand);
  const collapse = await screen.findByRole('button', { name: 'Collapse Server trace' });
  const panel = container.querySelector<HTMLElement>('.wf-panel--inline')!;
  const request = panel.querySelector<HTMLElement>('.wf-panel-body')!;
  expect(request.previousElementSibling?.contains(collapse)).toBe(true);
  const serverLabel = /Checkout API · server, start 0 ms, duration 350 ms/;
  expect(within(panel).getByRole('button', { name: serverLabel })).toBeTruthy();
  expect(within(panel).getByRole('button', { name: /INSERT order · db, start 170 ms, duration 160 ms/ })).toBeTruthy();
  await fireEvent.click(collapse);
  expect(collapse.getAttribute('aria-expanded')).toBe('false');
  expect(within(panel).queryByRole('button', { name: serverLabel })).toBeNull();
  expect(within(request).getByRole('button', { name: 'Copy Method' })).toBeTruthy();
  expect(expand.getAttribute('aria-expanded')).toBe('true');
  await fireEvent.click(collapse);
  expect(within(panel).getByRole('button', { name: serverLabel })).toBeTruthy();

  await fireEvent.click(screen.getByRole('button', { name: 'Expand resource #2' }));
  const unlinked = container.querySelector<HTMLElement>('.wf-panel--inline[data-panel-index="1"]')!;
  expect(unlinked.textContent).toContain('General');
  expect(unlinked.textContent).not.toContain('Server trace');
  await fireEvent.click(expand);
  await waitFor(() => expect(container.querySelector('.server-trace')).toBeNull());
  expect(unlinked.isConnected).toBe(true);
});

it('responds to late spans, loss of the server span and capture replacement without stale disclosures', async () => {
  const requestContext = (_: unknown, i: number) => i === 1 ? { traceId: server.traceId!, spanId: secondClient } : null;
  const { container, rerender } = render(HarWaterfall, { har, requestContext });
  await fireEvent.click(await screen.findByRole('button', { name: 'Expand resource #2' }));
  expect(container.querySelector('.server-trace')).toBeNull();
  await rerender({ har, requestContext, serverSpans: [otherServer] });
  expect(await screen.findByRole('button', { name: /Other server, start/ })).toBeTruthy();
  await rerender({ har, requestContext, serverSpans });
  expect(container.querySelector('.server-trace')).toBeNull();
  expect(screen.getByText('General')).toBeTruthy();
  await rerender({ har, requestContext, serverSpans: [otherServer] });
  await rerender({ har: { log: { ...har.log } }, requestContext, serverSpans: [otherServer] });
  expect(container.querySelector('.wf-panel--inline')).toBeNull();
  expect(container.querySelector('.server-trace')).toBeNull();
});

it('preserves an independently collapsed trace when another linked row opens and closes', async () => {
  const requestContext = (_: unknown, i: number) => i < 2
    ? { traceId: server.traceId!, spanId: i === 0 ? server.parentId! : secondClient } : null;
  const { container } = render(HarWaterfall, { har, requestContext, serverSpans: [...serverSpans, otherServer] });
  const first = await screen.findByRole('button', { name: 'Expand resource #1' });
  await fireEvent.click(screen.getByRole('button', { name: 'Expand resource #2' }));
  const toggle = await screen.findByRole('button', { name: 'Collapse Server trace' });
  await fireEvent.click(toggle);
  await fireEvent.click(first);
  expect(await screen.findByRole('button', { name: /Checkout API · server, start/ })).toBeTruthy();
  expect(container.querySelectorAll('.server-trace')).toHaveLength(2);
  await fireEvent.click(first);
  await waitFor(() => expect(container.querySelectorAll('.server-trace')).toHaveLength(1));
  expect(toggle.isConnected).toBe(true);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  await fireEvent.click(toggle);
  expect(screen.getByRole('button', { name: /Other server, start/ })).toBeTruthy();
});
