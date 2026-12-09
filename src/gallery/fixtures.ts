import type { Metric, Span, TableColumn } from '../lib/design-system/types';
import type { MetricChartDataset } from '../lib/design-system/metric-chart';
import type { FilterSchema } from '../lib/design-system/filter-state';
import type { Stitch, Thread } from '../lib/design-system/threads';
import type { Har } from '@corridora/waterfall';

export const timestamp = '2026-01-15T12:00:00Z';
export const points = [120, 145, 132, 210, 185, 142].map((value, i) => ({ label: `12:${String(i * 5).padStart(2, '0')}`, value }));
export const metric: Metric = { label: 'Request latency', value: '142 ms', description: 'Synthetic checkout requests', tone: 'good', statusLabel: 'Healthy', points };
export const rows = [{ method: 'GET', path: '/checkout', status: 200 }, { method: 'POST', path: '/orders', status: 202 }];
export const columns: TableColumn<(typeof rows)[number]>[] = [{ key: 'method', label: 'Method' }, { key: 'path', label: 'Path' }, { key: 'status', label: 'Status', numeric: true }];
export const options = [{ value: 'checkout', label: 'Checkout' }, { value: 'payments', label: 'Payments' }];
export const schema: FilterSchema = {
  properties: [{ key: 'service', label: 'Service', options }, { key: 'error', label: 'Errors', type: 'boolean', quickToggle: true }],
  metrics: [{ key: 'duration', label: 'Duration (ms)' }],
};
export const dataset: MetricChartDataset = {
  metrics: [{ name: 'request.duration', label: 'Request duration', unit: 'ms', type: 'gauge', description: 'Synthetic request latency' }],
  observations: points.map((point, i) => ({ metric: 'request.duration', timestamp: 1768478400 + i * 300, value: point.value, attributes: { 'service.name': 'checkout' } })),
  from: 1768478400, to: 1768480200,
  dimensions: [{ key: 'service.name', label: 'Service' }], source: 'Synthetic gallery data',
};
export const spans: Span[] = [
  { id: 'request', traceId: 'sample-trace', name: 'POST /checkout', service: 'checkout', start: 0, duration: 240, status: 'good' },
  { id: 'database', parentId: 'request', traceId: 'sample-trace', name: 'SELECT orders', service: 'database', start: 30, duration: 160, status: 'warning', attributes: { 'db.system': 'postgresql' } },
];
export const thread: Thread = { id: 'sample-thread', title: 'Checkout investigation', user_id: 'demo', created_at: timestamp, updated_at: timestamp };
export const stitch: Stitch = { id: 'sample-stitch', thread_id: thread.id, user_id: 'demo', timeline_order: 1, snapshot: { title: 'Checkout latency', surface: 'traces', duration: '240 ms' }, notes: 'Inspect database connection pressure.', attachments: [], author_first_name: 'Alex', created_at: timestamp, updated_at: timestamp };
export const post = { id: 'sample-post', slug: 'BlogArticle', title: 'Investigating checkout latency', excerpt: 'Follow a request from browser to database.', body: 'An illustrative article.', author_username: 'alex', author_name: 'Alex Example', published_at: timestamp };
export const articleHtml = '<p>This illustrative article follows a request from the browser to the database.</p>';
export const actions = [{ label: 'Explore components', href: '/design-system/' }];
export const steps = [{ title: 'Capture', description: 'Record the request.' }, { title: 'Investigate', description: 'Compare supporting evidence.' }, { title: 'Verify', description: 'Check the outcome.' }];
export const har: Har = { log: { version: '1.2', creator: { name: 'Gallery', version: '1' }, entries: [{
  startedDateTime: timestamp, time: 240,
  request: { method: 'GET', url: 'https://example.test/checkout', httpVersion: 'HTTP/1.1', headers: [], queryString: [], cookies: [], headersSize: -1, bodySize: 0 },
  response: { status: 200, statusText: 'OK', httpVersion: 'HTTP/1.1', headers: [], cookies: [], content: { size: 1024, mimeType: 'text/html' }, redirectURL: '', headersSize: -1, bodySize: 1024 },
  timings: { dns: -1, connect: -1, send: 5, wait: 200, receive: 35 },
}] } };
