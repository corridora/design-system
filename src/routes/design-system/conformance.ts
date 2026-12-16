import { components } from '../../gallery/catalog';

export const conformance = {
  metricStatus: 'Metric-card status pills collapse only when the header would overflow or truncate the metric name, retaining their tone and a focusable full-label tooltip; they expand when space returns.',
  requestValueCopy: 'HAR request panels provide keyboard-accessible value copying with live success/error feedback across metadata, timing, headers, parameters and captured body text; unavailable or redacted-only values have no copy action.',
  destinationHeaders: 'Editable and disabled header rows demonstrate add/remove, sensitive masking, and keep/replace stored values with host-owned serialization.',
  fieldHelp: 'Field previews demonstrate label tooltips with accessible descriptions; inline help remains supported.',
  purpose: 'Explore shared components with synthetic examples',
  components: components.map(component => component.name),
} as const;
