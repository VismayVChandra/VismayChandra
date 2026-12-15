/**
 * Typed access to the JSON data files.
 * Everything on the site reads from here, so the JSON files stay the single
 * source of truth: adding a project = adding one entry to projects.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import projectsRaw from '../data/projects.json';
import hardwareRaw from '../data/hardware.json';
import siteRaw from '../data/site.json';
import workshopsRaw from '../data/workshops.json';
import certificatesRaw from '../data/certificates.json';

export const PART_KINDS = [
  'hexnut', 'gear', 'drum', 'bearing', 'spring',
  'plate', 'shaft', 'pulley', 'washer', 'bracket',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export interface Media {
  poster?: string;
  video?: string;
  /** Extra screenshots shown as View B, View C… on the detail sheet. */
  gallery?: string[];
  /** Shown under the preview, e.g. to say a screenshot uses sample data. */
  caption?: string;
  /** Phone screenshots: shown side by side, uncropped. */
  portrait?: boolean;
}

export interface Project {
  slug: string;
  partNo: string;
  name: string;
  tagline: string;
  description: string;
  /** Optional: the problem it solves. Falls back to description. */
  problem?: string;
  /** Optional: what was built. Falls back to description. */
  built?: string;
  type: string[];
  stack: string[];
  /** Engineering highlights: shown as the detail sheet's inspection (QC) table. */
  highlights?: string[];
  status: string;
  links: { live?: string; playStore?: string; github?: string };
  part: PartKind;
  media: Media;
  /** Featured projects become parts of the hero assembly. */
  featured: boolean;
  /** Hidden projects are kept in the data but not shown anywhere. */
  hidden?: boolean;
  order: number;
}

export interface HardwareItem {
  slug: string;
  partNo: string;
  name: string;
  tagline: string;
  description: string;
  type: string[];
  tools: string[];
  highlights?: string[];
  status: string;
  role: string;
  team?: string[];
  mentor?: string;
  links: { live?: string; github?: string; writeup?: string };
  part: PartKind;
  media: Media;
  order: number;
}

export type Site = typeof siteRaw;

export interface Workshop {
  id: string;
  title: string;
  organiser: string;
  date: string;
  role: string;
  duration: string;
  attendees: string;
  summary: string;
  /** Paths under public/workshops/. */
  photos: string[];
  slides: string;
}

export type CertificateGroup = 'award' | 'training' | 'workshop' | 'event';

export interface Certificate {
  id: string;
  group: CertificateGroup;
  title: string;
  issuer: string;
  date: string;
  /** The project or work it relates to, if any. */
  for: string;
  /** Path under public/certificates/. */
  image: string;
  /** Shown under the title, e.g. why there is no scan. */
  note?: string;
}

/** True for any placeholder value Vismay still needs to fill in. */
export function isTodo(value: unknown): boolean {
  return typeof value === 'string' && /^\s*TODO\b/i.test(value);
}

/** A usable URL: non-empty and not a TODO placeholder. */
export function hasUrl(value: string | undefined | null): value is string {
  return !!value && value.trim() !== '' && !isTodo(value);
}

function toPart(value: unknown): PartKind {
  return (PART_KINDS as readonly string[]).includes(value as string)
    ? (value as PartKind)
    : 'gear';
}

const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order;

export const projects: Project[] = (projectsRaw as unknown as Project[])
  .filter((p) => !p.hidden)
  .map((p) => ({ ...p, part: toPart(p.part), media: p.media ?? {} }))
  .sort(byOrder);

export const hardware: HardwareItem[] = (hardwareRaw as unknown as HardwareItem[])
  .map((h) => ({ ...h, part: toPart(h.part), media: h.media ?? {} }))
  .sort(byOrder);

export const site: Site = siteRaw;

export const workshops: Workshop[] = workshopsRaw as Workshop[];

export const certificates: Certificate[] = certificatesRaw as Certificate[];

export const CERT_GROUPS: { key: CertificateGroup; title: string }[] = [
  { key: 'award', title: 'Awards' },
  { key: 'training', title: 'Training' },
  { key: 'workshop', title: 'Workshops conducted' },
  { key: 'event', title: 'Exhibits & presentations' },
];

/** BOM item number (1-based, in order). */
export function itemNo(p: Project): number {
  return projects.indexOf(p) + 1;
}

/** Parts of the hero assembly: featured projects, in BOM order. */
export const heroProjects: Project[] = projects.filter((p) => p.featured);

/** Best single outbound link for a project (used by the BOM LINK column). */
export function primaryLink(p: Project): { href: string; label: string } | null {
  if (hasUrl(p.links.live)) return { href: p.links.live, label: 'LIVE' };
  if (hasUrl(p.links.playStore)) return { href: p.links.playStore, label: 'PLAY' };
  if (hasUrl(p.links.github)) return { href: p.links.github, label: 'CODE' };
  return null;
}

/* ---------- Media ---------- */

/**
 * Returns the URL if it can actually be served: external URLs are trusted,
 * local paths must exist under public/. Prevents broken images when the JSON
 * names a file that has not been added yet.
 */
export function assetUrl(url: string | undefined | null): string | undefined {
  if (!hasUrl(url)) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  const file = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
  return fs.existsSync(file) ? url : undefined;
}

/* ---------- Sheet numbering ----------
 * Sheet 1 is the assembly (home page); project k (in order) is sheet k + 1;
 * the certificate register is the last sheet.
 */
export const CERT_SHEET = projects.length + 2;
export const TOTAL_SHEETS = CERT_SHEET;

export interface SheetRef {
  sheet: number;
  href: string;
  label: string;
}

const ASSEMBLY_SHEET: SheetRef = { sheet: 1, href: '/#projects', label: 'Assembly' };

export function sheetOf(p: Project): number {
  return projects.indexOf(p) + 2;
}

export function projectHref(p: Project): string {
  return `/projects/${p.slug}`;
}

/** Previous / next sheets, wrapping through the assembly sheet at either end. */
export function neighbours(p: Project): { prev: SheetRef; next: SheetRef } {
  const i = projects.indexOf(p);
  const ref = (q: Project | undefined): SheetRef =>
    q ? { sheet: sheetOf(q), href: projectHref(q), label: q.name } : ASSEMBLY_SHEET;
  return { prev: ref(projects[i - 1]), next: ref(projects[i + 1]) };
}

/** Every outbound link a project has, in display order. */
export function projectLinks(p: Project): { href: string; label: string; key: string }[] {
  const out: { href: string; label: string; key: string }[] = [];
  if (hasUrl(p.links.live)) out.push({ key: 'live', label: 'Live site', href: p.links.live });
  if (hasUrl(p.links.playStore)) out.push({ key: 'playStore', label: 'Play Store', href: p.links.playStore });
  if (hasUrl(p.links.github)) out.push({ key: 'github', label: 'GitHub', href: p.links.github });
  return out;
}
