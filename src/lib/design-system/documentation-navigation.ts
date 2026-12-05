export interface DocumentationNavigationLink { label: string; href: string }
export interface DocumentationNavigationGroup {
  label: string;
  links: DocumentationNavigationLink[];
  sections?: { label: string; links: DocumentationNavigationLink[] }[];
}

interface NavigationPage { audience: string; slug: string; title: string }

const groupOrder = ['Start', 'AI Assisted Setup', 'Integration Examples', 'Cross Browser Testing (CBT)', 'Freebin', 'Collect', '3rd Party Notices'];
const collectSections = ['Infrastructure', 'Resources', 'RUM', 'Frameworks', 'Languages', 'AI', 'Cloud providers', 'CDNs'];
const freebinSections = ['Getting started', 'Requests and bins', 'Tools and APIs', 'Limits'];
const noticeLabels: Record<string, string> = {
  '3rd-party/corridora': 'Corridora',
  '3rd-party/freebin': 'Freebin',
  'cbt/3rd-party': 'CBT',
};

function collectSection(slug: string): string | undefined {
  if (/^collect\/(?:browser-rum|data-privacy)$/.test(slug)) return 'RUM';
  if (/^collect\/setup\/backend\/infrastructure\/(?:hosts|http-probes)$/.test(slug)
    || /^collect\/setup\/backend\/services(?:\/|$)/.test(slug)) return 'Resources';
  if (slug === 'collect/setup/backend/infrastructure/aws-ec2') return 'Cloud providers';
  if (/^collect\/setup\/backend\/infrastructure(?:\/|$)/.test(slug)
    || /^collect\/setup\/clouds\/(?:terraform|ansible)(?:\/|$)/.test(slug)
    || /^collect\/setup\/clouds\/examples\/(?:terraform-ecs|ansible)(?:\/|$)/.test(slug)) return 'Infrastructure';
  if (/^collect\/setup\/clouds\/(?:cloudflare|akamai)$/.test(slug)) return 'CDNs';
  if (/^collect\/setup\/clouds(?:\/|$)/.test(slug)) return 'Cloud providers';
  if (/^collect\/setup\/backend\/languages(?:\/|$)/.test(slug)) return 'Languages';
  if (slug === 'collect/setup/backend' || /^collect\/setup\/backend\/apm(?:\/|$)/.test(slug)) return 'Frameworks';
  return undefined;
}

function destination(slug: string): [string, string?] {
  if (noticeLabels[slug] || slug.startsWith('3rd-party/')) return ['3rd Party Notices'];
  if (/^ai\/(?:node-express|python-fastapi)$/.test(slug)) return ['Integration Examples'];
  if (/^ai(?:\/|$)/.test(slug)) return ['AI Assisted Setup'];
  if (/^(?:integrations|examples)(?:\/|$)/.test(slug)) return ['Integration Examples'];
  if (/^cbt(?:\/|$)/.test(slug)) return ['Cross Browser Testing (CBT)'];
  if (/^freebin(?:\/|$)/.test(slug)) {
    const article = slug.split('/')[1];
    if (!article) return ['Freebin'];
    if (['quickstart', 'authentication'].includes(article)) return ['Freebin', 'Getting started'];
    if (['capture', 'configuration', 'replay'].includes(article)) return ['Freebin', 'Requests and bins'];
    if (article === 'limits') return ['Freebin', 'Limits'];
    return ['Freebin', 'Tools and APIs'];
  }
  if (/^collect(?:\/|$)/.test(slug)) return ['Collect', collectSection(slug)];
  if (/^administer(?:\/|$)/.test(slug)) return ['Collect', 'RUM'];
  if (/^reference(?:\/|$)/.test(slug)) return ['Start', 'Reference'];
  if (/^troubleshoot(?:\/|$)/.test(slug)) return ['Start', 'Troubleshooting'];
  return ['Start'];
}

/** Build the public docs hierarchy independently of article URLs and storage paths. */
export function publicDocumentationNavigation(pages: readonly NavigationPage[], base = '/docs'): DocumentationNavigationGroup[] {
  const groups: DocumentationNavigationGroup[] = groupOrder.map(label => {
    const sections = label === 'Start' ? ['Reference', 'Troubleshooting']
      : label === 'Collect' ? collectSections : label === 'Freebin' ? freebinSections : [];
    return { label, links: [], sections: sections.map(label => ({ label, links: [] })) };
  });
  for (const page of pages) {
    // The index and planning outline remain directly accessible, without extra sidebar sections.
    if (page.audience !== 'public' || !page.slug || page.slug === 'docs') continue;
    const [label, subsection] = destination(page.slug);
    const group = groups.find(group => group.label === label)!;
    const link = { label: noticeLabels[page.slug] ?? page.title, href: `${base}/${page.slug}` };
    if (subsection) group.sections!.find(section => section.label === subsection)!.links.push(link);
    else group.links.push(link);
  }
  const notices = groups.find(group => group.label === '3rd Party Notices')!;
  const noticeOrder = ['Corridora', 'Freebin', 'CBT'];
  const noticePosition = (label: string) => noticeOrder.includes(label) ? noticeOrder.indexOf(label) : noticeOrder.length;
  notices.links.sort((a, b) => noticePosition(a.label) - noticePosition(b.label));
  for (const group of groups) group.sections = group.sections!.filter(section => section.links.length);
  return groups.filter(group => group.links.length || group.sections!.length);
}
