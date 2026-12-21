import { vi } from 'vitest';

// jsdom does not perform layout. Plot sizing and floating controls need these
// browser APIs; behavior tests below assert state and accessible controls.
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});
vi.stubGlobal('matchMedia', () => ({ matches:false, addEventListener() {}, removeEventListener() {} }));
