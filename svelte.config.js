import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import adapter from '@sveltejs/adapter-static';
export default {
  preprocess: vitePreprocess(),
  kit: {
    files: { assets: 'public' },
    adapter: adapter({ pages: 'dist-gallery', assets: 'dist-gallery', fallback: '200.html', strict: false }),
    prerender: { entries: ['/', '/design-system/'] },
  },
};
