/**
 * Two-way hover sync between the BOM table, the SVG fallback and the 3D scene.
 * Anything with [data-slug] gets .is-active while its part is hovered/focused
 * anywhere on the page. Tiny and dependency-free: always loaded on the home page.
 */
export const HOVER_EVENT = 'vvc:part-hover';

export type HoverSource = 'bom' | 'fallback' | 'scene' | 'balloon';

export interface HoverDetail {
  slug: string | null;
  source: HoverSource;
}

export function emitHover(slug: string | null, source: HoverSource): void {
  document.dispatchEvent(new CustomEvent<HoverDetail>(HOVER_EVENT, { detail: { slug, source } }));
}

let current: string | null = null;

function apply(slug: string | null) {
  if (slug === current) return;
  document.querySelectorAll('.is-active[data-slug]').forEach((el) => el.classList.remove('is-active'));
  if (slug) {
    document
      .querySelectorAll(`[data-slug="${CSS.escape(slug)}"]`)
      .forEach((el) => el.classList.add('is-active'));
  }
  current = slug;
}

/** Wire hover/focus on elements that exist now (BOM rows, fallback parts). */
export function bindHoverSources(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement | SVGElement>('tr[data-slug], .fb-part[data-slug]').forEach((el) => {
    const slug = (el as HTMLElement).dataset.slug ?? null;
    const source: HoverSource = el.tagName.toLowerCase() === 'tr' ? 'bom' : 'fallback';
    el.addEventListener('pointerenter', () => emitHover(slug, source));
    el.addEventListener('pointerleave', () => emitHover(null, source));
    el.addEventListener('focusin', () => emitHover(slug, source));
    el.addEventListener('focusout', () => emitHover(null, source));
  });
}

export function initHoverSync(): void {
  document.addEventListener(HOVER_EVENT, (e) => apply((e as CustomEvent<HoverDetail>).detail.slug));
  bindHoverSources();
}
