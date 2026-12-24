import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import HarMediaWaterfall from '../src/lib/design-system/components/HarMediaWaterfall.svelte';
import HarRuntimeCharts from '../src/lib/design-system/components/HarRuntimeCharts.svelte';
import { readBrowserTelemetry } from '../src/lib/design-system/capture-diagnostics';
import telemetryFixture from './fixtures/browser-telemetry-v2.json';
import { frameAtTime, harMediaAxis, navigationMediaMilestones } from '../src/lib/design-system/har-media';
import { waterfallExample } from '../src/gallery/har-waterfall';

const origin = Date.parse(waterfallExample.log.entries[0].startedDateTime);
function capture() {
  return { log: { ...waterfallExample.log,
    pages: [{ id: 'page', startedDateTime: new Date(origin - 100).toISOString(), title: 'Example', pageTimings: {} }],
    entries: waterfallExample.log.entries.map(entry => ({ ...entry, pageref: 'page', time: 1900 })),
  } };
}
const frames = [100, 500, 1200].map(ms => ({ ms, src: `/frame-${ms}.png` }));
let pending: Map<number, FrameRequestCallback>;
let sequence = 0;
beforeEach(() => {
  pending = new Map();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { pending.set(++sequence, callback); return sequence; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
  vi.spyOn(performance, 'now').mockReturnValue(0);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('recorded time alignment', () => {
  it('renders v2 diagnostics and boundary gauges without private identity, with gaps between document segments', async () => {
    const data=readBrowserTelemetry(telemetryFixture);
    if (!data) throw new Error('Invalid runtime fixture');
    const { container }=render(HarRuntimeCharts,{data,originEpochMs:1000,durationMs:1000});
    expect(screen.getByText('Memory, DOM and rendering diagnostics')).toBeTruthy();
    await fireEvent.click(screen.getByText('Memory, DOM and rendering diagnostics'));
    expect(screen.getByRole('region',{name:'JavaScript heap used'})).toBeTruthy();
    expect(container.textContent).not.toMatch(/private-|secret\.invalid/);
    expect(screen.getByText('Boundary snapshots · 1 markers')).toBeTruthy();
    expect(container.textContent).toContain('1.91 MiB');
    const cpu=screen.getByRole('button',{name:'Seek using CPU utilization · page main thread'});
    expect(cpu.querySelector('path.series')?.getAttribute('d')).not.toContain('L');
    expect(container.textContent).toContain('not subtracted');
  });
  it('uses page origin, preserves the first-entry waterfall scale and prefers a step offset', () => {
    const har = capture();
    expect(harMediaAxis(har)).toEqual({ offsetMs: 100, durationMs: 1960 });
    Object.assign(har.log.entries[0], { _stepStartOffsetMs: 450 });
    expect(harMediaAxis(har)).toEqual({ offsetMs: 450, durationMs: 1960 });
    expect(harMediaAxis(waterfallExample).offsetMs).toBeNull();
    expect(harMediaAxis(null)).toEqual({ offsetMs: null, durationMs: 0 });
  });
  it('holds the recorded frame before the cursor without fabricating an earlier or future frame', () => {
    expect(frameAtTime(frames, 0)).toBe(-1);
    expect(frameAtTime(frames, 499)).toBe(0);
    expect(frameAtTime(frames, 500)).toBe(1);
    expect(frameAtTime(frames, 5000)).toBe(2);
    expect(frameAtTime([], 1000)).toBe(-1);
  });
});

describe('collapsible synchronized waterfall media', () => {
  it('starts collapsed and synchronizes frame selection, keyboard seeking and the red marker', async () => {
    await import('@corridora/waterfall');
    const { container } = render(HarMediaWaterfall, { har: capture(), frames });
    expect(screen.queryByRole('slider', { name: 'Media time' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Expand Video and filmstrip' }));
    expect(screen.getByRole('slider', { name: 'Media time' })).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Seek to captured frame at 0.500 s' }));
    await waitFor(() => expect(container.querySelector<HTMLElement>('.har-media-cursor')?.dataset.timeMs).toBe('500'));
    const marker = container.querySelector<HTMLElement>('.har-media-cursor')!;
    expect(marker.hidden).toBe(false);
    expect(parseFloat(marker.style.left)).toBeCloseTo(400 / 1960 * 100);
    await fireEvent.click(container.querySelector<HTMLButtonElement>('.wf-open-drawer')!);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: /^Close / }));
    await fireEvent.click(container.querySelector<HTMLButtonElement>('.wf-toggle-cols')!);
    expect(container.querySelector('.har-media-cursor')).toBe(marker);
    await fireEvent.keyDown(screen.getByRole('button', { name: 'Seek to captured frame at 0.500 s' }), { key: 'ArrowRight' });
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('1200');
    await fireEvent.click(screen.getByRole('button', { name: 'Collapse Video and filmstrip' }));
    await waitFor(() => expect(marker.hidden).toBe(true));
  });

  it('plays a filmstrip without video and pauses on collapse or capture replacement', async () => {
    const { rerender } = render(HarMediaWaterfall, { har: capture(), frames, expanded: true, durationMs: 3000 });
    await fireEvent.click(screen.getByRole('button', { name: 'Play filmstrip' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    const callback = pending.values().next().value!;
    pending.clear();
    await act(() => callback(750));
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('750');
    expect(screen.getByRole('button', { name: 'Seek to captured frame at 0.500 s' }).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(screen.getByRole('button', { name: 'Collapse Video and filmstrip' }));
    expect(pending.size).toBe(0);
    await rerender({ har: capture(), frames: [{ ms: 0, src: '/new.png' }], captureKey: 'new', expanded: true });
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('0');
    expect(screen.queryByRole('button', { name: 'Seek to captured frame at 0.500 s' })).toBeNull();
  });

  it('seeks real video from the slider and follows native video seeking', async () => {
    const { container } = render(HarMediaWaterfall, { har: capture(), frames, expanded: true, videoSrc: '/recording.webm', durationMs: 5000 });
    const video = container.querySelector('video')!;
    Object.defineProperty(video, 'duration', { configurable: true, value: 3 });
    Object.defineProperty(video, 'readyState', { configurable: true, value: 1 });
    await fireEvent.loadedMetadata(video);
    await fireEvent.input(screen.getByRole('slider', { name: 'Media time' }), { target: { value: '1200' } });
    expect(video.currentTime).toBe(1.2);
    video.currentTime = 0.6;
    await fireEvent.seeked(video);
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('600');
    await fireEvent.input(screen.getByRole('slider', { name: 'Media time' }), { target: { value: '4500' } });
    expect(video.currentTime).toBe(3);
    await fireEvent.seeked(video);
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('4500');
    await fireEvent.error(video);
    expect(screen.getByRole('button', { name: 'Play filmstrip' })).toBeTruthy();
  });

  it('retains usable diagnostics for missing media and unknown HAR alignment', async () => {
    const { container } = render(HarMediaWaterfall, { har: waterfallExample, expanded: true });
    expect(screen.getByRole('button', { name: 'Play filmstrip' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(/Media-to-HAR alignment is unavailable/)).toBeTruthy();
    await waitFor(() => expect(container.querySelector('.har-media-cursor')).toBeTruthy());
    expect(container.querySelector<HTMLElement>('.har-media-cursor')!.hidden).toBe(true);
  });

  it('scrubs only user-initiated filmstrip scrolling and ignores automatic scroll events', async () => {
    const { container } = render(HarMediaWaterfall, { har: capture(), frames, expanded: true });
    const strip = screen.getByRole('region', { name: 'Recorded filmstrip' });
    const buttons = strip.querySelectorAll<HTMLButtonElement>('.frame');
    Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 800 });
    buttons.forEach((button, index) => Object.defineProperties(button, { offsetLeft: { configurable: true, value: index * 100 }, offsetWidth: { configurable: true, value: 100 } }));
    await fireEvent.click(screen.getByRole('button', { name: 'Seek to captured frame at 0.500 s' }));
    strip.scrollLeft = 200;
    await fireEvent.scroll(strip);
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('500');
    await fireEvent.wheel(strip, { deltaX: 200 });
    await fireEvent.scroll(strip);
    expect((screen.getByRole('slider', { name: 'Media time' }) as HTMLInputElement).value).toBe('1200');
    expect(container.querySelector<HTMLButtonElement>('.frame.selected')?.getAttribute('aria-label')).toContain('1.200 s');
  });
});


it('offers only observed navigation milestones, preserving measured zero and hiding unknown/interval clocks', async () => {
  const metrics = { navigationTiming: {startTime:0, domContentLoadedEventEnd: 1200, loadEventEnd: 0}, paintTiming: [{name:'first-contentful-paint',startTime:0}], largestContentfulPaint:[{startTime:500},{startTime:900}] };
  const milestones = navigationMediaMilestones(metrics,true);
  expect(milestones.map(value=>[value.label,value.ms])).toEqual([['Navigation start',0],['FCP',0],['LCP',900],['DOMContentLoaded',1200]]);
  expect(navigationMediaMilestones(metrics,false)).toEqual([]);
  expect(navigationMediaMilestones(metrics,true,'interval')).toEqual([]);
  expect(navigationMediaMilestones({paintTiming:{},largestContentfulPaint:[null]} as never,true)).toEqual([]);
  expect(navigationMediaMilestones({largestContentfulPaint:Array.from({length:10001},()=>({startTime:0}))},true)).toEqual([]);
  render(HarMediaWaterfall,{frames,expanded:true,durationMs:2000,milestones});
  await fireEvent.click(screen.getByRole('button',{name:'Jump to LCP at 0.900 s'}));
  expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('900');
  expect(screen.queryByRole('button',{name:/Jump to Load /})).toBeNull();
});

it('bounds live thumbnails for 2400 frames while seeking and keyboard navigation reach the whole capture', async () => {
  const many = Array.from({length:2400},(_,index)=>({ms:index*100,src:`/large-${index}.png`}));
  const component=render(HarMediaWaterfall,{frames:many,expanded:true});
  expect(component.container.querySelectorAll('.frame')).toHaveLength(64);
  await fireEvent.input(screen.getByRole('slider',{name:'Media time'}),{target:{value:'230000'}});
  const selected=screen.getByRole('button',{name:'Seek to captured frame at 230.000 s'});
  expect(selected.getAttribute('aria-pressed')).toBe('true');
  await fireEvent.keyDown(selected,{key:'End'});
  await waitFor(()=>expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('239900'));
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Seek to captured frame at 239.900 s');
  expect(component.container.querySelectorAll('.frame')).toHaveLength(64);
  component.unmount();
  expect(pending.size).toBe(0);
});


it('ignores rejected play promises from recordings removed during replacement', async () => {
  let rejectPlay: (reason: Error) => void = () => {};
  vi.spyOn(HTMLMediaElement.prototype,'play').mockImplementation(()=>new Promise<void>((_resolve,reject)=>{rejectPlay=reject;}));
  const component=render(HarMediaWaterfall,{frames,videoSrc:'/old.webm',captureKey:'old',expanded:true});
  const old=component.container.querySelector('video');
  await fireEvent.click(screen.getByRole('button',{name:'Play video',exact:true}));
  await component.rerender({frames,videoSrc:'/new.webm',captureKey:'new',expanded:true});
  expect(component.container.querySelector('video')).not.toBe(old);
  await act(()=>rejectPlay(new Error('Old recording removed')));
  expect(screen.queryByText('Recording unavailable. Filmstrip controls remain available.')).toBeNull();
  expect(screen.getByRole('button',{name:'Play video',exact:true})).toBeTruthy();
});


it('accepts a host seek without replacing independent media playback controls',async()=>{
  const component=render(HarMediaWaterfall,{frames,expanded:true,cursorMs:500});
  expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('500');
  expect(screen.getByRole('button',{name:'Play filmstrip',exact:true})).toBeTruthy();
  await fireEvent.input(screen.getByRole('slider',{name:'Media time'}),{target:{value:'750'}});
  expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('750');
  await component.rerender({frames:[...frames],expanded:true,cursorMs:500});
  expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('500');
  await component.rerender({frames,expanded:true,cursorMs:1200});
  expect((screen.getByRole('slider',{name:'Media time'}) as HTMLInputElement).value).toBe('1200');
});
