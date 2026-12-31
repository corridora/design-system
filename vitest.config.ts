import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  test: {
    server: { deps: { inline: ['@corridora/waterfall'] } },
    environment: 'jsdom',
    include: ['evals/metric-authoring.test.ts', 'evals/origin-globe.test.ts', 'evals/har-media.test.ts', 'evals/har-server.test.ts', 'evals/har-comparison.test.ts', 'evals/cbt-evidence.test.ts', 'evals/telemetry-correlation.test.ts'],
    setupFiles: ['evals/metric-authoring.setup.ts'],
  },
});
