/** Bounded private Lighthouse evidence. Raw report HTML and URLs are never rendered. */
export interface LighthouseAuditRule {
  id: string;
  title: string;
  category: 'performance' | 'accessibility' | 'best-practices' | 'seo' | 'other';
  status: 'passed' | 'failed' | 'manual' | 'inapplicable' | 'informative' | 'error' | 'unavailable';
  score: number | null;
  impact: 'minor' | 'moderate' | 'serious' | 'critical' | null;
  description: string;
  elementCount: number | null;
  evidence: { selector?: string; snippet?: string; explanation?: string }[];
  truncated: boolean;
}
export interface LighthouseAuditDetails {
  schemaVersion: 1;
  source: 'lighthouse';
  scope: 'separate-desktop-url-audit';
  status: 'completed' | 'unavailable' | 'cancelled';
  version: string | null;
  rules: LighthouseAuditRule[];
  truncated: boolean;
}
/** Reconstruct only the recognized bounded evidence fields from the host response. */
export function readLighthouseAuditDetails(value: unknown): LighthouseAuditDetails | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as LighthouseAuditDetails;
  const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
  if (
    row.schemaVersion !== 1 ||
    row.source !== 'lighthouse' ||
    row.scope !== 'separate-desktop-url-audit' ||
    !['completed', 'unavailable', 'cancelled'].includes(row.status) ||
    !Array.isArray(row.rules) ||
    row.rules.length > 400 ||
    typeof row.truncated !== 'boolean' ||
    !(
      row.version === null ||
      (typeof row.version === 'string' && /^\d+\.\d+\.\d+$/.test(row.version))
    )
  )
    return null;
  let count = 0;
  const seen = new Set<string>();
  const rules: LighthouseAuditRule[] = [];
  for (const rule of row.rules) {
    if (
      !rule ||
      !text(rule.id, 100) ||
      !/^[a-z0-9-]+$/.test(rule.id) ||
      seen.has(rule.id) ||
      !text(rule.title, 300) ||
      !text(rule.description, 2000) ||
      !['performance', 'accessibility', 'best-practices', 'seo', 'other'].includes(rule.category) ||
      ![
        'passed',
        'failed',
        'manual',
        'inapplicable',
        'informative',
        'error',
        'unavailable',
      ].includes(rule.status) ||
      !(
        rule.score === null ||
        (typeof rule.score === 'number' &&
          Number.isFinite(rule.score) &&
          rule.score >= 0 &&
          rule.score <= 1)
      ) ||
      !(
        rule.impact === null || ['minor', 'moderate', 'serious', 'critical'].includes(rule.impact)
      ) ||
      !(
        rule.elementCount === null ||
        (Number.isSafeInteger(rule.elementCount) &&
          rule.elementCount >= 0 &&
          rule.elementCount <= 5000)
      ) ||
      typeof rule.truncated !== 'boolean' ||
      !Array.isArray(rule.evidence) ||
      rule.evidence.length > 20
    )
      return null;
    const evidence: LighthouseAuditRule['evidence'] = [];
    for (const item of rule.evidence) {
      if (!item || typeof item !== 'object' || ++count > 500) return null;
      const entry: LighthouseAuditRule['evidence'][number] = {};
      for (const key of ['selector', 'snippet', 'explanation'] as const) {
        if (item[key] !== undefined) {
          if (!text(item[key], key === 'selector' ? 500 : 1000)) return null;
          entry[key] = item[key];
        }
      }
      evidence.push(entry);
    }
    seen.add(rule.id);
    rules.push({
      id: rule.id,
      title: rule.title,
      category: rule.category,
      status: rule.status,
      score: rule.score,
      impact: rule.impact,
      description: rule.description,
      elementCount: rule.elementCount,
      evidence,
      truncated: rule.truncated,
    });
  }
  return {
    schemaVersion: 1,
    source: 'lighthouse',
    scope: 'separate-desktop-url-audit',
    status: row.status,
    version: row.version,
    rules,
    truncated: row.truncated,
  };
}
