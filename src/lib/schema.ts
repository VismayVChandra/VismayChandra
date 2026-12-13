/**
 * JSON-LD (schema.org) for search engines. Only real values are emitted:
 * TODO placeholders and missing links are left out, never guessed.
 */
import { hasUrl, isTodo, projectHref, site, type Project } from './data';

const SITE = 'https://vismaychandra.com';
const abs = (p: string) => new URL(p, SITE).href;
const PERSON_ID = `${SITE}/#person`;
const real = (v: string | undefined | null): v is string => !!v && v.trim() !== '' && !isTodo(v);

export function personLd() {
  const sameAs = [site.socials.linkedin, site.socials.github, site.socials.playStore].filter(hasUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': PERSON_ID,
    name: site.name,
    alternateName: [site.shortName, site.name].filter((n, i, a) => a.indexOf(n) === i),
    jobTitle: site.role,
    description: site.bio,
    url: `${SITE}/`,
    image: abs('/og/home.png'),
    ...(real(site.email) && !/^TODO@/i.test(site.email) ? { email: `mailto:${site.email}` } : {}),
    address: { '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressCountry: 'IN' },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'University Visvesvaraya College of Engineering',
      alternateName: site.education.short,
    },
    knowsAbout: ['Mechanical engineering', 'CAD', 'Product design', 'Prototyping', 'Web development', 'Android apps'],
    sameAs,
  };
}

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    url: `${SITE}/`,
    name: site.name,
    author: { '@id': PERSON_ID },
    inLanguage: 'en',
  };
}

function category(p: Project): string {
  const t = p.type.join(' ').toLowerCase();
  if (/game/.test(t)) return 'GameApplication';
  if (/developer|agent|tool/.test(t)) return 'DeveloperApplication';
  if (/study|education/.test(`${t} ${p.tagline}`.toLowerCase())) return 'EducationalApplication';
  return /mobile|android/.test(t) ? 'LifestyleApplication' : 'WebApplication';
}

function operatingSystem(p: Project): string {
  const t = p.type.join(' ').toLowerCase();
  if (/android|mobile/.test(t)) return 'Android';
  if (/locally|desktop|cli/.test(t)) return 'Windows, macOS, Linux';
  return 'Any (web browser)';
}

export function projectLd(p: Project) {
  const url = abs(projectHref(p));
  const sameAs = [p.links.live, p.links.playStore, p.links.github].filter(hasUrl);
  const stack = p.stack.filter(real);
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${url}#software`,
    name: p.name,
    url,
    ...(real(p.description) ? { description: p.description } : real(p.tagline) ? { description: p.tagline } : {}),
    ...(real(p.tagline) ? { headline: p.tagline } : {}),
    applicationCategory: category(p),
    operatingSystem: operatingSystem(p),
    ...(stack.length ? { keywords: stack.join(', ') } : {}),
    ...(real(p.status) ? { creativeWorkStatus: p.status } : {}),
    image: abs(`/og/${p.slug}.png`),
    author: { '@type': 'Person', '@id': PERSON_ID, name: site.name, url: `${SITE}/` },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function breadcrumbLd(p: Project) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Projects', item: `${SITE}/#projects` },
      { '@type': 'ListItem', position: 2, name: p.name, item: abs(projectHref(p)) },
    ],
  };
}
