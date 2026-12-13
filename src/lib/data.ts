/**
 * Typed access to the JSON data files.
 * Everything on the site reads from here, so the JSON files stay the single
 * source of truth: adding a project = adding one entry to projects.json.
 */
import projectsRaw from '../data/projects.json';
import hardwareRaw from '../data/hardware.json';
import siteRaw from '../data/site.json';

export const PART_KINDS = [
  'hexnut', 'gear', 'drum', 'bearing', 'spring',
  'plate', 'shaft', 'pulley', 'washer', 'bracket',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export interface Media { poster?: string; video?: string }

export interface Project {
  slug: string;
  partNo: string;
  name: string;
  tagline: string;
  description: string;
  type: string[];
  stack: string[];
  status: string;
  links: { live?: string; playStore?: string; github?: string };
  part: PartKind;
  media: Media;
  featured: boolean;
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
  status: string;
  role: string;
  links: { live?: string; github?: string; writeup?: string };
  part: PartKind;
  media: Media;
  order: number;
}

export type Site = typeof siteRaw;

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
  .map((p) => ({ ...p, part: toPart(p.part), media: p.media ?? {} }))
  .sort(byOrder);

export const hardware: HardwareItem[] = (hardwareRaw as unknown as HardwareItem[])
  .map((h) => ({ ...h, part: toPart(h.part), media: h.media ?? {} }))
  .sort(byOrder);

export const site: Site = siteRaw;

/** Best single outbound link for a project (used by the BOM LINK column). */
export function primaryLink(p: Project): { href: string; label: string } | null {
  if (hasUrl(p.links.live)) return { href: p.links.live, label: 'LIVE' };
  if (hasUrl(p.links.playStore)) return { href: p.links.playStore, label: 'PLAY' };
  if (hasUrl(p.links.github)) return { href: p.links.github, label: 'CODE' };
  return null;
}
