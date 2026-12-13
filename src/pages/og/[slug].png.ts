/**
 * Open Graph images, generated at build time: /og/home.png and /og/<slug>.png.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { projects, type Project } from '../../lib/data';
import { renderOg } from '../../lib/og';

export const getStaticPaths = (() => [
  { params: { slug: 'home' }, props: { project: undefined } },
  ...projects.map((p) => ({ params: { slug: p.slug }, props: { project: p } })),
]) satisfies GetStaticPaths;

export const GET: APIRoute<{ project?: Project }> = async ({ props }) => {
  const png = await renderOg(props.project);
  return new Response(png as BodyInit, {
    headers: { 'Content-Type': 'image/png' },
  });
};
