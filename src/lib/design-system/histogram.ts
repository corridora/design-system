export interface MetricHistogramBucket {
  lower: number | null;
  upper: number | null;
  count: number;
}

const values = new Intl.NumberFormat('en', { maximumSignificantDigits: 21 });
export const histogramCount = (count: number) => new Intl.NumberFormat('en').format(count);

/** OTLP explicit buckets are lower-exclusive and upper-inclusive. */
export function histogramRange(bucket: MetricHistogramBucket, unit = ''): string {
  const format = (value: number) => `${values.format(value)}${unit ? ` ${unit}` : ''}`;
  if (bucket.lower == null && bucket.upper == null) return 'All values';
  if (bucket.lower == null) return `≤ ${format(bucket.upper!)}`;
  if (bucket.upper == null) return `> ${format(bucket.lower)}`;
  return `(${format(bucket.lower)}, ${format(bucket.upper)}]`;
}

export function histogramScale(buckets: MetricHistogramBucket[]) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const maximum = Math.max(1, ...buckets.map(bucket => bucket.count));
  return { total, maximum, ticks: [...new Set([maximum, Math.round(maximum / 2), 0])] };
}

/** Build lower-exclusive, upper-inclusive display buckets from individual observations. */
export function histogramFromSamples(samples: readonly number[], bucketLimit = 20): MetricHistogramBucket[] {
  const values = samples.filter(Number.isFinite);
  if (!values.length) return [];
  const minimum = values.reduce((minimum,value) => Math.min(minimum,value),Infinity);
  const maximum = values.reduce((maximum,value) => Math.max(maximum,value),-Infinity);
  const span = maximum-minimum;
  if (!span || !Number.isFinite(span)) return [{lower:null,upper:maximum,count:values.length}];
  const limit = Number.isFinite(bucketLimit) ? Math.max(1,Math.min(100,Math.trunc(bucketLimit))) : 20;
  const count = Math.min(limit,Math.ceil(Math.sqrt(values.length)));
  // Deduplicate boundaries that round to the same value for very narrow ranges.
  const boundaries = [...new Set(Array.from({length:count},(_,index) => index === count-1 ? maximum : minimum+span*((index+1)/count)))];
  const buckets = boundaries.map((upper,index): MetricHistogramBucket => ({lower:index ? boundaries[index-1] : null,upper,count:0}));
  for (const value of values) {
    let first = 0, last = buckets.length-1;
    while (first < last) {
      const middle = Math.floor((first+last)/2);
      if (value <= boundaries[middle]) last = middle;
      else first = middle+1;
    }
    buckets[first].count++;
  }
  return buckets;
}
