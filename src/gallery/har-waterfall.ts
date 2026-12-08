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
