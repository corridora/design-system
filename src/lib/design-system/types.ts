export type Point = { label: string; value: number };
export type Tone = "good" | "warning" | "critical" | "info" | "neutral";
export type Metric = {
  label: string;
  value: string;
  description?: string;
  statusLabel?: string;
  change?: string;
  tone?: Tone;
  points?: Point[];
};
export type VitalSummary = {
  name: string;
  value: string;
  threshold: string;
  status?: 'good' | 'warning' | 'critical';
  change?: string;
  points?: Point[];
};
export type Span = {
  id: string;
  name: string;
  service: string;
  start: number;
  duration: number;
  status?: Tone;
  parentId?: string;
  traceId?: string;
  timestamp?: string;
  kind?: string;
  links?: { trace_id: string; span_id: string }[];
  resourceAttributes?: Record<string, string>;
  attributes?: Record<string, string>;
};
export type LogEntry = {
  id: string;
  timestamp: string;
  level: "TRACE" | "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL" | "UNSPECIFIED" | "UNKNOWN";
  service: string;
  message: string;
  traceId?: string;
  spanId?: string;
  sessionId?: string;
  attributes?: Record<string, string>;
};
/** Shared record for telemetry events and an entity's chronological history. */
export type TimelineItem = {
  id: string;
  /** ISO timestamp including its timezone. Invalid timestamps are shown last. */
  timestamp: string;
  kind: string;
  title: string;
  service?: string;
  entityId?: string;
  tone?: Tone;
  attributes?: Record<string, unknown>;
};
export type ErrorGroup = {
  id: string;
  name: string;
  count: number;
  users: number | string;
  traceId?: string;
  change: string;
  service: string;
};
export type SessionEvent = {
  time: number;
  type: string;
  label: string;
  traceId?: string;
  timestamp?: string;
};
export type Session = {
  id: string;
  user: string;
  browser: string;
  device: string;
  duration: number;
  country: string;
  events: SessionEvent[];
  startedAt?: string;
  traceIds?: string[];
  pageRoute?: string;
  pageCount?: number;
  errorCount?: number;
};
export type TableColumn<T> = {
  key: keyof T;
  label: string;
  /** Right-align measurements with tabular monospaced figures, retaining their units. */
  numeric?: boolean;
  /** Monospaced identifiers; color still follows the actual link or text. */
  mono?: boolean;
  /** Disable header sorting for action or otherwise unordered columns. */
  sortable?: boolean;
  /** Map a column to its server query key; null permits local sorting only. */
  serverSortKey?: string | null;
  format?: (value: T[keyof T], row: T) => string;
  /** Display content only; use TableAction for interactive row actions. */
  cell?: import('svelte').Snippet<[value: T[keyof T], row: T]>;
};
/** Render helpers for tables with custom cells or server-managed sorting/pagination. */
export type DataTableRenderers = {
  caret: import('svelte').Snippet<[record: unknown, key?: string, label?: string]>;
  details: import('svelte').Snippet<[record: unknown, key?: string, columns?: number]>;
};
export type TableAction<T> = {
  id: string;
  label: string;
  icon?: string;
  iconOnly?: boolean;
  tone?: 'default' | 'primary' | 'danger';
  disabled?: boolean | ((row: T) => boolean);
  hidden?: (row: T) => boolean;
  /** Return a message to announce completion, such as a successful copy. */
  onClick: (row: T) => void | string | Promise<void | string>;
};
export type Distribution = { good: number; warning: number; poor: number };
export type FilterScope = { from: string; to: string; project: string; service: string; environment: string };
