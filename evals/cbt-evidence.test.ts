import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import CaptureStatistics from '../src/lib/design-system/components/CaptureStatistics.svelte';
import LighthouseAuditDetails from '../src/lib/design-system/components/LighthouseAuditDetails.svelte';
import {
  captureStatistics,
  captureQuantile,
  type CaptureObservation,
} from '../src/lib/design-system/capture-statistics';
import { readLighthouseAuditDetails } from '../src/lib/design-system/lighthouse-audit';
import { statisticObservations, auditEvidence } from '../src/gallery/cbt-evidence';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const cohort = (values: (number | null)[]): CaptureObservation[] =>
  values.map((value, index) => ({
    ...statisticObservations[0],
    id: `capture-${index}`,
    capturedAt: `2026-12-01T00:00:0${index}Z`,
    metrics: { ...statisticObservations[0].metrics, lcp: value },
  }));
it('selects an actual deterministic representative for odd, even, zero and tied observations', () => {
  for (const [values, median, q1, q3, representative] of [
    [[0, 10, 20], 10, 5, 15, 'capture-1'],
    [[0, 10, 20, 30], 15, 7.5, 22.5, 'capture-1'],
    [[0], 0, 0, 0, 'capture-0'],
    [[null], null, null, null, null],
  ] as const) {
    const stats = captureStatistics(cohort([...values]));
    const metric = stats.metrics.find(row => row.key === 'lcp')!;
    expect(metric.median).toBe(median);
    expect(metric.q1).toBe(q1);
    expect(metric.q3).toBe(q3);
    expect(stats.representative).toBe(representative);
    expect(metric.count).toBe(values.filter(value => value !== null).length);
  }
  const reversed = cohort([10, 20]);
  reversed[0].capturedAt = '2026-12-02T00:00:00Z';
  expect(captureStatistics(reversed).representative).toBe('capture-1');
  expect(captureQuantile([], 0.5)).toBeNull();
});
it('excludes unknown, different, failed, cancelled, imported and differently defined measurements without hiding rows', () => {
  const rows = cohort([10, 20, 30, 40, 50, 60, 70, 80]);
  rows[1].conditions = null;
  rows[2].conditions = { ...rows[2].conditions!, cache: 'warm' };
  rows[3].state = 'failed';
  rows[4].state = 'cancelled';
  rows[5].provenance = 'webpagetest';
  rows[6].definitions = { ...rows[6].definitions, lcp: 'another-method' };
  rows[7].metrics = { lcp: null };
  const stats = captureStatistics(rows);
  expect(stats.observations).toHaveLength(8);
  expect(stats.metrics[0].count).toBe(1);
  expect(stats.metrics[0].exclusions).toHaveLength(7);
  expect(stats.observations[1].exclusion).toMatch(/unavailable/);
  expect(stats.observations[2].exclusion).toMatch(/Different/);
  expect(() => captureStatistics(Array(21).fill(rows[0]))).toThrow(/20/);
});
it('presents per-metric coverage and resets representative/export state on cohort replacement', async () => {
  const view = render(CaptureStatistics, { observations: cohort([0, 20, 30]), identity: 'a' });
  expect(screen.getByRole('table', { name: 'Observed capture statistics' })).toBeTruthy();
  expect(screen.getByText(/capture-1\. Selected nearest/)).toBeTruthy();
  await fireEvent.change(screen.getByRole('combobox', { name: 'Primary metric' }), {
    target: { value: 'fcp' },
  });
  await view.rerender({ observations: cohort([null]), identity: 'b' });
  await fireEvent.change(screen.getByRole('combobox', { name: 'Primary metric' }), {
    target: { value: 'lcp' },
  });
  expect(screen.getByText(/No representative/)).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Download observations JSON' })).toBeNull();
});
it('renders hostile element evidence as text, preserves manual/inapplicable/error status and never scans a page', async () => {
  const value = structuredClone(auditEvidence);
  value.rules[0].evidence[0].snippet = '<img src=x onerror="alert(1)"><script>alert(1)</script>';
  const parsed = readLighthouseAuditDetails({ ...value, privateReport: 'do-not-project' })!;
  expect(JSON.stringify(parsed)).not.toContain('do-not-project');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const view = render(LighthouseAuditDetails, { data: parsed });
  expect(view.container.querySelector('img,script')).toBeNull();
  expect(screen.getByText(/<img src=x/)).toBeTruthy();
  await fireEvent.change(screen.getByRole('combobox', { name: 'Audit result' }), {
    target: { value: 'manual' },
  });
  expect(screen.getByText('logical-tab-order')).toBeTruthy();
  expect(screen.queryByText('button-name')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  expect(
    readLighthouseAuditDetails({ ...value, rules: Array(401).fill(value.rules[0]) }),
  ).toBeNull();
});
it('exports only after host reauthorization and cancels stale exports on cohort replacement', async () => {
  const create = vi.fn(() => 'blob:fixture');
  const revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, { createObjectURL: create, revokeObjectURL: revoke }),
  );
  const denied = vi.fn(async () => {
    throw new Error('Revoked');
  });
  const view = render(CaptureStatistics, {
    observations: cohort([0]),
    onexport: denied,
    identity: 'a',
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Prepare observations JSON' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/reauthorize/);
  expect(create).not.toHaveBeenCalled();
  let finish: (value: unknown) => void = () => {};
  const pending = vi.fn(
    (_metric: string, signal: AbortSignal) =>
      new Promise(resolve => {
        finish = resolve;
        expect(signal.aborted).toBe(false);
      }),
  );
  await view.rerender({ observations: cohort([0]), onexport: pending, identity: 'b' });
  await fireEvent.click(screen.getByRole('button', { name: 'Prepare observations JSON' }));
  await view.rerender({ observations: cohort([20]), onexport: pending, identity: 'c' });
  finish({ private: 'old-scope' });
  await Promise.resolve();
  expect(create).not.toHaveBeenCalled();
  expect(screen.queryByRole('link', { name: 'Download observations JSON' })).toBeNull();
});

it('does not treat unknown location labels as matching recorded conditions',()=>{
 const rows=cohort([10,20]);rows.forEach(row=>row.conditions={...row.conditions!,location:'Unavailable'});
 expect(captureStatistics(rows).metrics[0].count).toBe(0);
});
