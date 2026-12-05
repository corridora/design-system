/** Shared shapes for marketing-site components (header, hero, sections, CTA band, footer). */
export type MarketingLink = { label: string; href: string; current?: boolean; /** Shows a disclosure chevron (e.g. Product). */ menu?: boolean };
export type MarketingAction = MarketingLink & {
  /** primary renders the filled navy action; signal the yellow one; secondary the outlined one. */
  tone?: 'primary' | 'signal' | 'secondary';
  /** Icon name from the shared icon set. */
  icon?: string;
  iconPosition?: 'start' | 'end';
};
/** Dropdown for a navigation item with menu: true (e.g. Product): an overview link plus feature links. */
export type MarketingMenu = {
  title: string; overview: MarketingLink;
  items: { label: string; href: string; description?: string; icon?: string; current?: boolean }[];
};
export type MarketingLinkColumn = { heading: string; links: MarketingLink[] };
export type MarketingFeature = { title: string; description?: string; icon?: string; highlight?: boolean };
export type MarketingFoundationItem = string | { label: string; icon?: string; href?: string };

/** True for links that leave the marketing site (demo, app login). */
export const isExternal = (href: string) => /^https?:\/\//.test(href);
