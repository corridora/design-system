import type { OriginGlobeData } from '../lib/design-system/origin-geography';

// Synthetic traffic for the shared globe; never reads product telemetry.
export const requestOriginExample: OriginGlobeData = {
  locations: [
    { country: 'US', region: 'US-CO', city: 'Denver', requests: 130 },
    { country: 'US', region: 'US-CA', city: 'San Francisco', requests: 80 },
    { country: 'CA', region: 'CA-ON', city: 'Toronto', requests: 60 },
    { country: 'GB', region: '', city: 'London', requests: 40 },
    { country: 'AU', region: '', city: 'Sydney', requests: 25 },
    { country: '', region: '', city: '', requests: 20 },
  ],
  total_requests: 355,
  omitted_requests: 0,
};
