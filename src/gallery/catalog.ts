// Discover the shipped components, including subpath-only exports and primitives.
const sources = import.meta.glob<string>([
  '../lib/design-system/components/**/*.svelte',
  '../lib/design-system/ui/*.svelte',
], { query: '?raw', import: 'default' });

function category(name: string) {
  if (/^(Chat|Suggestion|Investigation|Stitch|Thread|Evidence)/.test(name)) return 'Chat and investigations';
  if (/^(Marketing|Feature|Product|Blog|Cta|Plan|Pricing|Signup|Step|LinkCard|RequestWaterfall)/.test(name)) return 'Marketing and content';
  if (/^(Filter|VitalsFilter|AdvancedFilter|TokenFilter)/.test(name)) return 'Filters and tables';
  if (/^(Metric|Gauge|Distribution|Histogram|MixedChart|TimeSeries|Experience|RequestOrigin|TelemetryCorrelation|TraceWaterfall|Har|CaptureStatistics|LighthouseAudit|SessionTraces)/.test(name)) return 'Metrics and telemetry';
  if (/(Field|Form)$/.test(name) || /^(Auth|Calendar|Combobox|DestinationHeaders|SearchInput)/.test(name)) return 'Forms and authentication';
  return 'Layout and controls';
}

export const components = Object.entries(sources).map(([path, loadSource]) => {
  const name = path.split('/').at(-1)!.replace('.svelte', '');
  return { name, category: category(name), loadSource, path: path.replace('../lib/', 'src/lib/') };
}).sort((a, b) => a.name.localeCompare(b.name));

export const categories = [...new Set(components.map(component => component.category))].sort();
export const componentHref = (name: string) => `/design-system/${encodeURIComponent(name)}/`;
