/** Stable preset IDs and explicit capability limits; hosts own admission and descriptor resolution. */
export const MOBILE_TEST_PRESETS = [
  { id: 'android-lower-v1', label: 'Emulated Android · Lower powered', devices: ['CBT Android lower v1'], cpu: 6, engine: 'chromium',
    detail: '360 × 780 · DPR 3 · 6× host-relative CPU slowdown. Uncalibrated; not a physical Galaxy A24.' },
  { id: 'android-flagship-v1', label: 'Emulated Android · Flagship', devices: ['CBT Android flagship v1'], cpu: 2, engine: 'chromium',
    detail: 'Galaxy S24 layout · 2× host-relative CPU slowdown. Uncalibrated; not physical-phone performance.' },
  { id: 'iphone-lower-v1', label: 'Emulated iPhone · Lower powered · Layout only', devices: ['CBT iPhone lower v1'], cpu: 1, engine: 'webkit',
    detail: 'iPhone SE (3rd gen) layout in WebKit. CPU/network conditioning is unavailable; this is a layout test.' },
  { id: 'iphone-flagship-v1', label: 'Emulated iPhone · Flagship · Layout only', devices: ['CBT iPhone flagship v1'], cpu: 1, engine: 'webkit',
    detail: 'iPhone 17 Pro layout in WebKit. CPU/network conditioning is unavailable; this is a layout test.' },
] as const;
