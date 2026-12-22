import type { Har, HarEntry } from '@corridora/waterfall';

const entry = (path: string, offset: number, response: string): HarEntry => ({
  startedDateTime: new Date(Date.UTC(2026, 0, 1, 12, 0, 0, offset)).toISOString(),
  time: 240,
  request: {
    method: 'POST', url: `https://example.test${path}`, httpVersion: 'HTTP/2',
    headers: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Accept', value: 'text/html' }],
    queryString: [], cookies: [], headersSize: -1, bodySize: 18,
    postData: { mimeType: 'application/json', text: '{"item":"example"}' },
  },
  response: {
    status: 200, statusText: 'OK', httpVersion: 'HTTP/2',
    headers: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }], cookies: [],
    content: { size: 1024, mimeType: 'text/html', text: response },
    redirectURL: '', headersSize: -1, bodySize: 1024,
  },
  serverIPAddress: '192.0.2.1',
  timings: { blocked: 12, _blocked_queueing: 4, dns: 8, connect: 15, ssl: 10, send: 5, wait: 165, receive: 35 },
});

export const waterfallExample: Har = {
  log: {
    version: '1.2', creator: { name: 'Gallery', version: '1' },
    entries: [
      entry('/checkout/orders/confirmation/details?mode=preview', 0, '<h3>Order confirmed</h3><p>Your example order is ready.</p>'),
      entry('/api/inventory', 30, '<p>Example inventory is available.</p>'),
      entry('/api/shipping', 60, '<p>Example shipping quote is ready.</p>'),
    ],
  },
};

export const mediaWaterfallExample: Har = {
  log: { ...waterfallExample.log,
    pages: [{ id: 'media', title: 'Illustrative media timeline', startedDateTime: waterfallExample.log.entries[0].startedDateTime, pageTimings: {} }],
    entries: Array.from({ length: 80 }, (_, index) => ({ ...entry(`/assets/resource-${index}.js`, index * 30, 'Example response'), pageref: 'media' })),
  },
};
export const mediaFrames = Array.from({ length: 31 }, (_, index) => ({ ms: index * 100,
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#eee"/><rect width="${index * 5}" height="20" y="70" fill="#6b4eff"/><text x="12" y="45">Example ${index * 100} ms</text></svg>`)}`,
}));


/** Illustrative data only; the gallery never claims these are measured samples. */
export const mediaTelemetry = {
  schemaVersion: 1 as const, collector: 'cdp-performance-v1' as const, scope: 'page-main-thread' as const,
  startedAtEpochMs: Date.parse(mediaWaterfallExample.log.pages![0].startedDateTime), durationMs: 3000, intervalMs: 250,
  status: 'ready' as const, cpuStatus: 'ready' as const, mainThreadStatus: 'ready' as const, bandwidthStatus: 'ready' as const,
  longTasksStatus: 'ready' as const, clockUncertaintyMs: 3, dropped: 0,
  samples: Array.from({ length: 12 }, (_, i) => ({ ms: (i + 1) * 250, durationMs: 250, cpuPercent: (i * 17) % 90,
    mainThreadMs: (i * 37) % 250, receivedBytes: i < 7 ? (i + 1) * 10000 : 0 })),
  longTasks: [{ ms: 400, durationMs: 120 }, { ms: 1000, durationMs: 180 }],
};
