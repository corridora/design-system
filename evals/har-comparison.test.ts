import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import HarMediaComparison from '../src/lib/design-system/components/HarMediaComparison.svelte';
import HarRuntimeCharts from '../src/lib/design-system/components/HarRuntimeCharts.svelte';
import { readBrowserTelemetry, readVisualProgress } from '../src/lib/design-system/capture-diagnostics';

let animations: Map<number, FrameRequestCallback>;
let sequence = 0;
beforeEach(() => {
  animations = new Map();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { animations.set(++sequence, callback); return sequence; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => animations.delete(id));
  vi.spyOn(performance, 'now').mockReturnValue(0);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('shares a real elapsed cursor without stretching shorter captures and resets on replacement', async () => {
  const captures = [
    { key: 'a:first', label: 'Baseline', durationMs: 1000, frames: [0, 500, 1000].map(ms => ({ ms, src: `/a-${ms}.png`, completeness: ms / 10 })) },
    { key: 'b:first', label: 'Comparison', durationMs: 3000, frames: [0, 1000, 3000].map(ms => ({ ms, src: `/b-${ms}.png` })) },
  ];
  const component = render(HarMediaComparison, { captures });
  const slider = screen.getByRole('slider', { name: 'Comparison time' });
  await fireEvent.input(slider, { target: { value: '2000' } });
  expect(slider.getAttribute('aria-valuetext')).toBe('2.000 seconds');
  expect(screen.getByText('Capture ended at 1.000 s. The final recorded frame is held.')).toBeTruthy();
  const baseline = screen.getByRole('region', { name: 'Baseline', exact: true });
  await fireEvent.click(baseline.querySelectorAll<HTMLButtonElement>('.frame')[1]);
  expect(slider.getAttribute('aria-valuetext')).toBe('0.500 seconds');
  expect(screen.getByText('50.0% visual progress')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Play comparison' }));
  await act(async () => { const next = [...animations.values()].at(-1)!; next(500); });
  expect(Number((slider as HTMLInputElement).value)).toBe(1000);
  await component.rerender({ captures: captures.map(capture => ({ ...capture, key: capture.key + ':repeat' })) });
  expect(Number((screen.getByRole('slider', { name: 'Comparison time' }) as HTMLInputElement).value)).toBe(0);
  expect(screen.getByRole('button', { name: 'Play comparison' })).toBeTruthy();
  component.unmount();
});

it('projects only bounded diagnostic evidence, retaining real zero values and rejecting fabricated states', () => {
  const progress = { schemaVersion: 1, method: 'rgb-difference-v1', origin: 'navigation', reference: 'last-recorded-frame',
    sampleWidth: 32, sampleHeight: 32, noiseThreshold: 8, durationMs: 1000, status: 'ready',
    samples: [{ ms: 0, percent: 0 }, { ms: 1000, percent: 100 }], speedIndex: 1000, visuallyComplete: 1000,
    secret: 'must-never-project' };
  expect(readVisualProgress(progress)?.samples[0].percent).toBe(0);
  expect(JSON.stringify(readVisualProgress(progress))).not.toContain('must-never-project');
  expect(readVisualProgress({ ...progress, samples: [{ ms: 0, percent: -1 }] })).toBeNull();
  expect(readVisualProgress({ ...progress, status: 'partial' })).toBeNull();
});

it('renders four supported runtime series and never guesses an unknown time origin', () => {
  const data = readBrowserTelemetry({ schemaVersion: 1, collector: 'cdp-performance-v1', startedAtEpochMs: 100000,
    durationMs: 1000, intervalMs: 250, scope: 'page-main-thread', status: 'ready', cpuStatus: 'ready', mainThreadStatus: 'ready',
    bandwidthStatus: 'ready', longTasksStatus: 'ready', clockUncertaintyMs: 2, dropped: 0,
    samples: [{ ms: 250, durationMs: 250, cpuPercent: 0, mainThreadMs: 0, receivedBytes: 0 },
      { ms: 500, durationMs: 250, cpuPercent: 70, mainThreadMs: 200, receivedBytes: 20000 }], longTasks: [{ ms: 400, durationMs: 80 }] });
  expect(data).not.toBeNull();
  const component = render(HarRuntimeCharts, { data, originEpochMs: 100000, durationMs: 1000 });
  expect(screen.getAllByRole('img')).toHaveLength(4);
  component.unmount();
  render(HarRuntimeCharts, { data, originEpochMs: null, durationMs: 1000 });
  expect(screen.queryAllByRole('img')).toHaveLength(0);
  expect(screen.getByText('Runtime samples are retained, but alignment to this capture is unavailable.')).toBeTruthy();
});


it('extends the shared playback range to the actual loaded video duration', async () => {
  render(HarMediaComparison, { captures: [{ key: 'video', label: 'Video', durationMs: 1000,
    videoSrc: '/recording.webm', frames: [{ ms: 0, src: '/frame.png' }] }] });
  const recording = screen.getByLabelText('Captured recording');
  Object.defineProperty(recording, 'duration', { configurable: true, value: 5 });
  await fireEvent.loadedMetadata(recording);
  expect(screen.getByRole('slider', { name: 'Comparison time' }).getAttribute('max')).toBe('5000');
});
