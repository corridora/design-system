const buckets = ['good', 'needs_improvement', 'bad'] as const;

function ratingValues(params: URLSearchParams, key: string): string[] {
  if (params.getAll(key).length > 1) throw new Error(`Supply ${key.replaceAll('_', ' ')} only once.`);
  const raw = params.get(key)?.trim();
  if (!raw) return [];
  const values = raw.split(',').map(value => value.trim() === 'poor' ? 'bad' : value.trim());
  if (values.some(value => !buckets.some(bucket => bucket === value)))
    throw new Error(`Choose supported ${key.replaceAll('_', ' ').toUpperCase()} score buckets.`);
  return buckets.filter(bucket => values.includes(bucket));
}

/** Encode exclusions using the rating buckets supported by the Experience list API. */
export function experienceRatingSelection(params: URLSearchParams, metric: string) {
  const included = ratingValues(params, metric);
  const excluded = ratingValues(params, `not_${metric}`);
  const remaining = buckets.filter(bucket => !excluded.includes(bucket));
  const allowed = remaining.filter(bucket => !included.length || included.includes(bucket));
  if ((included.length || excluded.length) && !allowed.length)
    throw new Error(`${metric.toUpperCase()} filters exclude every score bucket. Remove a conflicting rating filter.`);
  // Applied URLs contain effective inclusions plus the original exclusions. Avoid
  // displaying redundant positive conditions when reopening an exclusion filter.
  const redundant = excluded.length > 0 && included.length === remaining.length && remaining.every(bucket => included.includes(bucket));
  return {
    included: redundant ? [] : included,
    excluded,
    value: included.length || excluded.length ? allowed.join(',') : '',
  };
}
