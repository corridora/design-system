// Design conformance: the typed contract every page route declares.
//
// Each `app/src/routes/**/+page.svelte` has a sibling `conformance.ts` that default-exports
// `defineConformance({...})`. `evals/conformance.mjs` fails for any page without one ("undeclared"),
// validates the declaration, and runs the evals the page opts into:
//   tokens        → evals/drift.mjs        (no hard-coded colors, sizes, radii or fonts; known tokens only)
//   composition   → evals/composition.mjs  (built from design-system components, no re-implemented UI)
//   contentParity → evals/content-parity.mjs (copy matches its source; differences logged in evals/CHANGES.md)
//   render        → evals/render.mjs (rendered contrast, colors, font sizes and radii in light and dark)
// Existing debt is tracked in the eval baselines, not hidden: a page that declares a rule passes while
// its findings are all in the baseline and fails on any new one. Opting out of a rule needs an
// exception with a reason. Keep declarations as plain literals: the eval reads them without a TS compiler.
// See evals/README.md.

/** What a page is for; decides which rules are expected. */
export type PageKind = 'marketing' | 'app' | 'prototype' | 'gallery';

/** The conformance rules; `true` means the page is checked by that eval. */
export type ConformanceRule = 'tokens' | 'composition' | 'contentParity' | 'render';

export interface ConformanceException {
  /** Rule id this exception covers: a ConformanceRule, or an eval rule id such as `raw-dialog`. */
  rule: string;
  /** Why the page cannot follow the rule (yet). */
  reason: string;
  /** Who approved the exception. */
  approvedBy?: string;
}

export interface PageConformance {
  kind: PageKind;
  /** Person or team that owns the page's design. */
  owner?: string;
  rules: {
    /** Design tokens only: checked by evals/drift.mjs. */
    tokens: boolean;
    /** Built from design-system components: checked by evals/composition.mjs. */
    composition: boolean;
    /** Copy parity with a source of truth: checked by evals/content-parity.mjs. */
    contentParity?: { source: string } | false;
    /**
     * What actually renders (evals/render.mjs, light and dark): text contrast, and computed colors, font sizes and
     * radii from the resolved tokens. Defaults to true for marketing and prototype pages (false needs an exception),
     * false otherwise; enabled pages are always rendered and reported.
     */
    render?: boolean;
  };
  /** Deliberate, approved departures from a rule. A rule set to false needs one. */
  exceptions?: ConformanceException[];
  /** enabled = live; hidden = built but not linked/published; draft = work in progress. */
  status?: 'enabled' | 'hidden' | 'draft';
}

/** Identity helper that type-checks a page's conformance declaration. */
export const defineConformance = (c: PageConformance): PageConformance => c;
