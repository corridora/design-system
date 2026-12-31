import type { TelemetryJourney } from '../lib/design-system/telemetry-correlation';

const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
const spanId = '00f067aa0ba902b7';
const serverId = '8a1c6548e20a12c3';
const operation = 'POST /api/checkout';
export const checkoutTraceparent = `00-${traceId}-${spanId}-01`;

export const checkoutJourney: TelemetryJourney = {
  pageId: 'p-18',
  sessionId: 's-72',
  lcpMs: 395,
  requests: [
    { name: 'document', start: 0, record: 'navigation', timing: { setup: 30, connect: 25, wait: 20, download: 115 } },
    { name: 'app.css', start: 90, record: 'resource', timing: { setup: 15, wait: 45, download: 30 } },
    { name: 'checkout.js', start: 160, timing: { setup: 20, wait: 125, download: 75 } },
    { name: operation, start: 440, record: 'client', traceId, spanId, timing: { setup: 15, wait: 377, download: 28 } },
  ],
  spans: [
    { id: serverId, traceId, parentId: spanId, name: operation, service: 'Checkout API', kind: 'server',
      start: 470, duration: 350, label: 'Checkout API · server' },
    { id: '7209c196be52de61', traceId, parentId: serverId, name: 'inventory call', service: 'Inventory',
      start: 510, duration: 110, showInTable: false },
    { id: 'c920dfab61ad31e2', traceId, parentId: serverId, name: 'INSERT order', service: 'Orders', kind: 'db',
      start: 640, duration: 160, label: 'INSERT order · db' },
  ],
};
