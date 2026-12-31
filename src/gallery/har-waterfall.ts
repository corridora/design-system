import type { BrowserTelemetry } from '../lib/design-system/capture-diagnostics';
import type { Har, HarEntry } from '@corridora/waterfall';
import { checkoutTraceparent } from './telemetry-correlation';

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

const checkout = entry('/api/checkout', 0, '<p>Order received.</p>');
checkout.request.headers.push({ name: 'traceparent', value: checkoutTraceparent });
checkout.time = 420;
checkout.timings = { blocked: 10, dns: 0, connect: 0, send: 5, wait: 377, receive: 28 };

export const waterfallExample: Har = {
  log: {
    version: '1.2', creator: { name: 'Gallery', version: '1' },
    entries: [
      checkout,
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
  "schemaVersion": 2,
  "collector": "browser-runtime-v2",
  "startedAtEpochMs": Date.parse(mediaWaterfallExample.log.pages![0].startedDateTime),
  "durationMs": 3000,
  "intervalMs": 250,
  "scope": "page-main-thread",
  "status": "ready",
  "cpuStatus": "ready",
  "mainThreadStatus": "ready",
  "bandwidthStatus": "ready",
  "longTasksStatus": "ready",
  "counterStatus": "ready",
  "clockUncertaintyMs": 2,
  "dropped": 0,
  "samples": [
    {
      "ms": 250,
      "durationMs": 250,
      "cpuPercent": 0,
      "mainThreadMs": 0,
      "receivedBytes": 10000,
      "segment": 1,
      "gap": null,
      "scriptMs": 0,
      "layoutMs": 0,
      "styleMs": 0,
      "heapUsedBytes": 2000000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 100,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 500,
      "durationMs": 250,
      "cpuPercent": 17,
      "mainThreadMs": 37,
      "receivedBytes": 20000,
      "segment": 1,
      "gap": null,
      "scriptMs": 5,
      "layoutMs": 2,
      "styleMs": 1,
      "heapUsedBytes": 2100000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 110,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 750,
      "durationMs": 250,
      "cpuPercent": 34,
      "mainThreadMs": 74,
      "receivedBytes": 30000,
      "segment": 1,
      "gap": null,
      "scriptMs": 10,
      "layoutMs": 4,
      "styleMs": 2,
      "heapUsedBytes": 2200000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 120,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 1000,
      "durationMs": 250,
      "cpuPercent": 51,
      "mainThreadMs": 111,
      "receivedBytes": 40000,
      "segment": 1,
      "gap": null,
      "scriptMs": 15,
      "layoutMs": 6,
      "styleMs": 3,
      "heapUsedBytes": 2300000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 130,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 1250,
      "durationMs": 250,
      "cpuPercent": 68,
      "mainThreadMs": 148,
      "receivedBytes": 50000,
      "segment": 1,
      "gap": null,
      "scriptMs": 20,
      "layoutMs": 8,
      "styleMs": 4,
      "heapUsedBytes": 2400000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 140,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 1500,
      "durationMs": 250,
      "cpuPercent": 85,
      "mainThreadMs": 185,
      "receivedBytes": 60000,
      "segment": 1,
      "gap": null,
      "scriptMs": 25,
      "layoutMs": 10,
      "styleMs": 5,
      "heapUsedBytes": 2500000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 150,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 1750,
      "durationMs": 250,
      "cpuPercent": null,
      "mainThreadMs": null,
      "receivedBytes": null,
      "segment": 2,
      "gap": "navigation",
      "scriptMs": null,
      "layoutMs": null,
      "styleMs": null,
      "heapUsedBytes": 2600000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 160,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 2000,
      "durationMs": 250,
      "cpuPercent": 29,
      "mainThreadMs": 9,
      "receivedBytes": 0,
      "segment": 2,
      "gap": null,
      "scriptMs": 35,
      "layoutMs": 14,
      "styleMs": 7,
      "heapUsedBytes": 2700000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 170,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 2250,
      "durationMs": 250,
      "cpuPercent": 46,
      "mainThreadMs": 46,
      "receivedBytes": 0,
      "segment": 2,
      "gap": null,
      "scriptMs": 40,
      "layoutMs": 16,
      "styleMs": 8,
      "heapUsedBytes": 2800000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 180,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 2500,
      "durationMs": 250,
      "cpuPercent": 63,
      "mainThreadMs": 83,
      "receivedBytes": 0,
      "segment": 2,
      "gap": null,
      "scriptMs": 45,
      "layoutMs": 18,
      "styleMs": 9,
      "heapUsedBytes": 2900000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 190,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 2750,
      "durationMs": 250,
      "cpuPercent": 80,
      "mainThreadMs": 120,
      "receivedBytes": 0,
      "segment": 2,
      "gap": null,
      "scriptMs": 50,
      "layoutMs": 20,
      "styleMs": 10,
      "heapUsedBytes": 3000000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 200,
      "listeners": 3,
      "queryDurationMs": 2
    },
    {
      "ms": 3000,
      "durationMs": 250,
      "cpuPercent": 7,
      "mainThreadMs": 157,
      "receivedBytes": 0,
      "segment": 2,
      "gap": null,
      "scriptMs": 55,
      "layoutMs": 22,
      "styleMs": 11,
      "heapUsedBytes": 3100000,
      "heapTotalBytes": 4000000,
      "documents": 2,
      "nodes": 210,
      "listeners": 3,
      "queryDurationMs": 2
    }
  ],
  "longTasks": [
    {
      "ms": 300,
      "durationMs": 80,
      "segment": 1
    }
  ],
  "segments": [
    {
      "id": 1,
      "document": 1,
      "startMs": 0,
      "endMs": 1500,
      "reason": "initial",
      "documentTimeOriginEpochMs": 1000,
      "clockOffsetMs": 0,
      "clockUncertaintyMs": 2
    },
    {
      "id": 2,
      "document": 2,
      "startMs": 1500,
      "endMs": 3000,
      "reason": "navigation",
      "documentTimeOriginEpochMs": 1400,
      "clockOffsetMs": 0,
      "clockUncertaintyMs": 2
    }
  ],
  "boundaries": [
    {
      "ms": 100,
      "kind": "step-start",
      "step": "0001",
      "segment": 1,
      "sample": 0
    }
  ],
  "overhead": {
    "source": "runner-monotonic-wall-clock",
    "queries": 12,
    "queryTotalMs": 24,
    "queryMaxMs": 2,
    "missedTicks": 0,
    "queryFailures": 0,
    "popupCount": 0,
    "perturbation": "not-subtracted"
  },
  "provenance": {
    "requestedBrowser": "chrome",
    "engine": "chromium",
    "channel": "chrome",
    "browserVersion": "145.0.0.0",
    "agentVersion": "1.3.0",
    "playwrightVersion": "1.61.1",
    "identitySource": "playwright-browser",
    "userAgentSource": "explicit",
    "headless": true,
    "viewport": {
      "width": 900,
      "height": 700
    },
    "deviceScaleFactor": 1,
    "isMobile": false,
    "hasTouch": false,
    "javaScriptEnabled": true,
    "requestedCpuSlowdown": 1,
    "requestedConnection": null,
    "counterSource": "cdp-performance-and-memory",
    "counterScope": "page-target",
    "pageSource": "page-reported",
    "subframes": "not-separated",
    "workers": "not-collected",
    "popups": "not-collected",
    "pageReported": {
      "hardwareConcurrency": 8,
      "deviceMemoryGiB": 4
    }
  }
} satisfies BrowserTelemetry;
