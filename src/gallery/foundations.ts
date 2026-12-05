// Foundations: the token layer beneath every component. Token NAMES live here;
// every value is read live from the cascade (getComputedStyle), so pages follow the theme.
import tokensSource from "../lib/tokens.css?raw";

export type FoundationId =
  | "color"
  | "typography"
  | "spacing"
  | "radius"
  | "elevation"
  | "motion"
  | "iconography";

export interface Foundation {
  id: FoundationId;
  name: string;
  icon: string;
  description: string;
  keywords: string;
}

export const foundations: Foundation[] = [
  {
    id: "color",
    name: "Color",
    icon: "eye",
    description: "Brand, ink, surface, line, status and chart tokens with live values and text contrast.",
    keywords: "colour palette brand navy signal yellow link ink text surface background line border status success warning danger info chart series contrast",
  },
  {
    id: "typography",
    name: "Typography",
    icon: "file",
    description: "Saira for display, Inter for interface text, JetBrains Mono for code, and the shared type scale.",
    keywords: "type font fonts saira inter jetbrains mono display heading body text scale size line height weight",
  },
  {
    id: "spacing",
    name: "Spacing",
    icon: "columns",
    description: "The 4px-based spacing scale used for padding, gaps and layout rhythm.",
    keywords: "space spacing gap padding margin scale layout",
  },
  {
    id: "radius",
    name: "Radius",
    icon: "box",
    description: "Corner radii from small controls to dialogs, plus the full radius for avatars and dots.",
    keywords: "radius corner rounded border-radius pill avatar chip",
  },
  {
    id: "elevation",
    name: "Elevation",
    icon: "layers",
    description: "Shadow tokens from resting buttons to toasts and floating overlays.",
    keywords: "elevation shadow depth raised overlay",
  },
  {
    id: "motion",
    name: "Motion",
    icon: "play",
    description: "Durations and easing for hover feedback, state changes and chat messages.",
    keywords: "motion animation transition duration easing ease reduced motion",
  },
  {
    id: "iconography",
    name: "Iconography",
    icon: "sparkles",
    description: "The Corridora brand mark and the shared 24px stroke icon set, with the BrandMark, Icon and IconSet components.",
    keywords: "icon icons iconography svg glyph iconset symbol logo mark brandmark brand",
  },
];

/** V4 roles shared by marketing and the operator interface. */
export const brandRules = [
  { title: 'Ink carries actions', description: 'Use navy primary controls in light themes and near-white controls in dark themes. Reserve blue for links, focus, and selection.' },
  { title: 'Signal marks the point', description: 'Give each product view one main yellow emphasis. Marketing can use bolder brand sections; keep headings and actions legible within each section.' },
  { title: 'Status describes evidence', description: 'Use success, warning, and danger for recorded state with a text label. Missing measurements remain unknown.' },
  { title: 'Data keeps its meaning', description: 'Right-align measurements in mono with units. Keep identifiers complete in details and use link color only when they navigate.' },
  { title: 'Proof stays attributable', description: 'Keep illustrative examples labeled. Customer identities and outcomes need approved evidence; agent findings retain their scope and receipts.' },
];

export function filterFoundations(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return foundations.filter((foundation) =>
    words.every((word) =>
      `${foundation.name} foundation ${foundation.description} ${foundation.keywords}`
        .toLowerCase()
        .includes(word),
    ),
  );
}

// ---------- Token discovery (names from tokens.css) ----------
const declared = new Set(
  [...tokensSource.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]),
);

/** Keep only names that tokens.css actually declares. */
export const present = (names: string[]) => names.filter((name) => declared.has(name));

/** Names in tokens.css matching a pattern, in source order. */
export const matching = (pattern: RegExp) => [...declared].filter((name) => pattern.test(name));

export interface ColorToken {
  name: string;
  label: string;
  text?: boolean;
  /** Background the contrast ratio is measured against (default --surface). */
  on?: string;
}

export interface ColorGroup {
  name: string;
  description: string;
  tokens: ColorToken[];
}

const colorGroup = (name: string, description: string, tokens: ColorToken[]): ColorGroup => ({
  name,
  description,
  tokens: tokens.filter((token) => declared.has(token.name)),
});

export const colorGroups: ColorGroup[] = [
  colorGroup("Brand", "Navy carries the brand, signal yellow marks the one thing to notice, and blue is for links.", [
    { name: "--site-blue", label: "Navy", text: true },
    { name: "--navy", label: "Deep navy" },
    { name: "--signal", label: "Signal yellow" },
    { name: "--signal-ink", label: "Ink on signal", text: true, on: "--signal" },
    { name: "--link", label: "Link blue", text: true },
    { name: "--highlight", label: "Highlight" },
    { name: "--brand-mark-bg", label: "Brand mark tile" },
    { name: "--brand-mark-ink", label: "Brand mark C" },
  ]),
  colorGroup("Ink", "Text colors. Ratios are measured against --surface (or the paired fill) in the current theme.", [
    { name: "--ink", label: "Ink · primary text", text: true },
    { name: "--muted", label: "Muted · secondary text", text: true },
    { name: "--ink-faint", label: "Faint · placeholders, meta", text: true },
  ]),
  colorGroup("Surfaces", "Page, card and well backgrounds, from the page canvas to selected rows.", [
    { name: "--bg", label: "Page background" },
    { name: "--surface", label: "Surface · cards, panels" },
    { name: "--surface-raised", label: "Surface raised" },
    { name: "--surface-sunken", label: "Surface sunken · wells" },
    { name: "--selected", label: "Selected" },
    { name: "--selected-ink", label: "Selected ink", text: true, on: "--selected" },
  ]),
  colorGroup("Lines", "Dividers and borders. Use the strong line for control and button edges.", [
    { name: "--line", label: "Line · dividers" },
    { name: "--line-strong", label: "Line strong · control edges" },
  ]),
  colorGroup("Status", "Semantic state colors, each with a tinted background for badges and alerts.", [
    { name: "--success", label: "Success", text: true },
    { name: "--success-bg", label: "Success background" },
    { name: "--warning", label: "Warning", text: true },
    { name: "--warning-bg", label: "Warning background" },
    { name: "--danger", label: "Danger", text: true },
    { name: "--danger-bg", label: "Danger background" },
    { name: "--info", label: "Info", text: true },
    { name: "--info-bg", label: "Info background" },
  ]),
  colorGroup("Chart series", "Series colors in plotting order; the callout marks a single highlighted value.", [
    ...matching(/^--chart-\d+$/).map((name) => ({ name, label: `Series ${name.slice(8)}` })),
    { name: "--chart-callout", label: "Callout" },
  ]),
];

// ---------- Typography ----------
export interface FontFamily {
  token: string;
  family: string;
  role: string;
  usage: string;
  specimen: string;
  weights: number[];
}

const weightsFor = (family: string) =>
  [...tokensSource.matchAll(/@font-face\s*\{([^}]*)\}/g)]
    .map((match) => match[1])
    .filter((body) => body.includes(`"${family}"`))
    .map((body) => Number(/font-weight:\s*(\d+)/.exec(body)?.[1]))
    .filter(Boolean)
    .sort((a, b) => a - b);

export const fontFamilies: FontFamily[] = [
  {
    token: "--font-display",
    family: "Saira",
    role: "Display",
    usage: "Page titles, hero and section headlines, stat numbers. Medium (500) by default with slight tracking; never for body copy.",
    specimen: "Find the cause, not the noise.",
    weights: weightsFor("Saira"),
  },
  {
    token: "--font-sans",
    family: "Inter",
    role: "Body & interface",
    usage: "All interface text: labels, controls, tables, body copy. 400 for reading, 500 for labels, 600–700 for emphasis.",
    specimen: "Every span, log and session in one thread.",
    weights: weightsFor("Inter"),
  },
  {
    token: "--font-mono",
    family: "JetBrains Mono",
    role: "Code & data",
    usage: "Code, identifiers, attribute keys, trace IDs and eyebrow labels. Keep it to values people copy or compare.",
    specimen: "trace_id=4bf92f3577b34da6",
    weights: weightsFor("JetBrains Mono"),
  },
];

export interface TypeStep {
  name: string;
  size: string;
  lineHeight: string;
  font: string;
  weight: string;
  usage: string;
  sample: string;
}

const step = (
  name: string,
  size: string,
  lineHeight: string,
  font: string,
  weight: string,
  usage: string,
  sample: string,
): TypeStep => ({ name, size, lineHeight, font, weight, usage, sample });

export const typeScale: TypeStep[] = [
  step("Display", "--font-size-display", "--line-height-display", "--font-display", "--display-weight", "Marketing and hero headlines", "One system. Every signal."),
  step("Display small", "--font-size-display-sm", "--line-height-display-sm", "--font-display", "--display-weight", "Section headlines, large stats", "Investigate with context"),
  step("Page title", "--font-size-page-title", "--line-height-page-title", "--font-display", "--display-weight", "The h1 of an application page", "Checkout latency"),
  step("Heading 3", "--font-size-h3", "--line-height-h3", "--font-sans", "--panel-header-font-weight", "Panel group and dialog headings", "Slowest endpoints"),
  step("Title", "--font-size-title", "--line-height-title", "--font-sans", "--panel-header-font-weight", "Card and drawer titles", "Request waterfall"),
  step("Heading 4", "--font-size-h4", "--line-height-h4", "--font-sans", "--panel-header-font-weight", "Subsection headings", "Span attributes"),
  step("Card title", "--font-size-card-title", "--line-height-card-title", "--font-sans", "--panel-header-font-weight", "Card and list item titles", "p95 response time"),
  step("Lead", "--font-size-lead", "--line-height-lead", "--font-sans", "--font-weight-normal", "Intro paragraphs under a title", "Follow one request from the browser to the database."),
  step("UI · body", "--font-size-ui", "--line-height-ui", "--font-sans", "--font-weight-normal", "Default interface and body text", "Showing 24 of 1,280 spans from the last hour."),
  step("Nested", "--font-size-nested", "--line-height-nested", "--font-sans", "--font-weight-normal", "Secondary text, badges, tooltips", "Updated 2 minutes ago · checkout-service"),
  step("Meta", "--font-size-meta", "--line-height-meta", "--font-sans", "--font-weight-label", "Captions, axis labels, eyebrows", "LAST 24 HOURS"),
  step("Code", "--font-size-code", "--line-height-code", "--font-mono", "--font-weight-normal", "Inline code and attribute values", "http.route = \"/api/checkout\""),
].filter((entry) => declared.has(entry.size));

// ---------- Scales ----------
export const spacingTokens = matching(/^--space-\d+$/).sort(
  (a, b) => Number(a.slice(8)) - Number(b.slice(8)),
);

export const radiusTokens = present(["--radius-sm", "--radius", "--radius-lg", "--radius-xl", "--radius-full"]);
export const radiusUsage: Record<string, string> = {
  "--radius-sm": "Chips, badges, checkboxes, tags",
  "--radius": "Buttons, inputs, menus, tooltips",
  "--radius-lg": "Panels, cards, alerts",
  "--radius-xl": "Dialogs and large surfaces",
  "--radius-full": "Avatars and status dots only",
};

export const shadowTokens = present(["--shadow-xs", "--shadow-sm", "--shadow", "--shadow-lg"]);
export const shadowUsage: Record<string, string> = {
  "--shadow-xs": "Resting buttons and inputs",
  "--shadow-sm": "Hovered buttons, selected nav items",
  "--shadow": "Menus, popovers, raised cards",
  "--shadow-lg": "Toasts, dialogs, floating panels",
};

export const durationTokens = present(["--duration-fast", "--duration", "--duration-message"]);
export const durationUsage: Record<string, string> = {
  "--duration-fast": "Hover and press feedback",
  "--duration": "State changes: open, close, select",
  "--duration-message": "Chat messages entering the thread",
};
export const easingTokens = present(["--ease"]);

// ---------- Live value helpers ----------
export type Rgb = [number, number, number, number];

/** Parse a computed color (rgb()/rgba() or color(srgb …)) into 0–255 channels + alpha. */
export function parseColor(value: string): Rgb | null {
  const rgb = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/.exec(value);
  if (rgb) return [+rgb[1], +rgb[2], +rgb[3], alpha(rgb[4])];
  const srgb = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?/.exec(value);
  if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, alpha(srgb[4])];
  return null;
}
const alpha = (value?: string) =>
  value === undefined ? 1 : value.endsWith("%") ? parseFloat(value) / 100 : +value;

export function toHex([r, g, b, a]: Rgb) {
  const hex = [r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("");
  return `#${hex}${a < 1 ? Math.round(a * 255).toString(16).padStart(2, "0") : ""}`.toUpperCase();
}

const luminance = ([r, g, b]: Rgb) => {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};

/** WCAG 2 contrast ratio (foreground composited over an opaque background). */
export function contrast(fg: Rgb, bg: Rgb) {
  const a = fg[3];
  const mixed: Rgb = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)) as unknown as Rgb;
  mixed[3] = 1;
  const [hi, lo] = [luminance(mixed), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const contrastGrade = (ratio: number) =>
  ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "Fails";
