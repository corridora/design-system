import { execFileSync } from "node:child_process";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

// The commit this dev server serves, so /design-system and /preview can flag a stale evals/conformance-report.json.
const evalsGitHead = (() => { try { return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch { return ""; } })();

export default defineConfig({
  define: { __EVALS_GIT_HEAD__: JSON.stringify(evalsGitHead) },
  plugins: [sveltekit()],
  resolve: { dedupe: ["svelte", "@sveltejs/kit"] },
  server: { host: "127.0.0.1" },
});
