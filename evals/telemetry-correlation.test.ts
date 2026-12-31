import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import TelemetryCorrelation from '../src/lib/design-system/components/TelemetryCorrelation.svelte';
import { checkoutJourney } from '../src/gallery/telemetry-correlation';

afterEach(cleanup);

it('presents checkout records, browser timing and nested server work together', () => {
  render(TelemetryCorrelation, { journey: checkoutJourney });
  for (const name of ['Telemetry storage', 'Browser waterfall', 'Backend trace']) {
    expect(screen.getByRole('heading', { name })).toBeTruthy();
  }
  const table = within(screen.getByRole('table'));
  expect(table.getAllByRole('row')).toHaveLength(7);
  expect(table.getByRole('row', { name: /440.*client span.*POST \/api\/checkout.*420 ms/i })).toBeTruthy();
  expect(table.getByRole('row', { name: /470.*server span.*350 ms/i })).toBeTruthy();
  expect(table.getByRole('row', { name: /395.*LCP.*395 ms/i })).toBeTruthy();
  expect(screen.getByRole('button', { name: /checkout\.js, start 160 ms, duration 220 ms/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /inventory call, start 510 ms, duration 110 ms/ })).toBeTruthy();
});

it('plots every layer on the navigation clock without adding child durations to the server span', () => {
  const { container } = render(TelemetryCorrelation, { journey: checkoutJourney });
  const bars = [...container.querySelectorAll<HTMLElement>('.bar')];
  expect(bars.map(bar => [bar.style.left, bar.style.width])).toEqual([
    ['0%', '19%'], ['9%', '9%'], ['16%', '22%'], ['44%', '42%'],
    ['47%', '35%'], ['51%', '11%'], ['64%', '16%'],
  ]);
  expect(container.querySelector<HTMLElement>('.marker')?.style.left).toBe('39.5%');
});

it('selects the first client and switches backend spans by full trace ID even when suffixes match', async () => {
  const first = { name: 'GET /cart', start: 10, record: 'client', timing: { wait: 40 },
    traceId: '100000000000000000000000000e4736', spanId: 'cart' } as const;
  const second = { ...first, name: 'GET /total', start: 60,
    traceId: '200000000000000000000000000e4736', spanId: 'total' };
  const spans = [first, second].map(request => ({
    id: 'server', traceId: request.traceId, parentId: request.spanId, service: 'shop',
    name: request.name, label: request.spanId + ' handler', start: request.start + 5,
    duration: 30, kind: 'server', showInTable: false,
  }));
  const onselect = vi.fn();
  render(TelemetryCorrelation, { journey: { requests: [first, second], spans }, onselect });
  expect(screen.getByRole('button', { name: /cart handler/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /total handler/ })).toBeNull();
  await fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: /GET \/total/ }));
  expect(onselect).toHaveBeenCalledWith(second);
  expect(screen.getByRole('button', { name: /total handler/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /cart handler/ })).toBeNull();
});

it('keeps a zero LCP distinct from a missing milestone and never joins missing trace IDs', async () => {
  const journey = {
    requests: [{ name: 'GET /cart', start: 0, timing: { wait: 20 }, record: 'client' as const }],
    spans: [{ id: 'server', name: 'GET /cart', label: 'unlinked handler', service: 'shop',
      start: 0, duration: 20, showInTable: false }],
  };
  const view = render(TelemetryCorrelation, { journey: { ...journey, lcpMs: 0 } });
  expect(screen.getByRole('row', { name: /LCP.*\b0 ms/i })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /unlinked handler/ })).toBeNull();
  await view.rerender({ journey });
  expect(screen.queryByRole('row', { name: /LCP/i })).toBeNull();
});

it('distinguishes measured short requests from missing or invalid timing', () => {
  const { container } = render(TelemetryCorrelation, { journey: { requests: [
    { name: 'cached', start: 0, timing: { wait: 0 } },
    { name: 'short', start: 1, timing: { wait: 0.1, download: 0.3 } },
    { name: 'unknown', start: 2, timing: {} },
    { name: 'invalid', start: 3, timing: { wait: -1 } },
  ], spans: [] } });
  expect(screen.getByRole('button', { name: /cached, start 0 ms, duration 0 ms/ })).toBeTruthy();
  const short = screen.getByRole('button', { name: /short, start 1 ms, duration 0.4 ms/ });
  expect(short.querySelector<HTMLElement>('[data-phase="wait"]')?.style.width).toBe('25%');
  expect(screen.getAllByText('Timing unavailable')).toHaveLength(2);
  expect(container.innerHTML).not.toMatch(/NaN%|Infinity%/);
});
