/**
 * Build-time Open Graph images (1200×630 PNG), drawn like a sheet of the site:
 * blueprint grid, double border with zone markers, the part(s) in side
 * elevation and a big title block. Text is converted to outlines with
 * opentype.js (from the self-hosted Plex WOFF files) and the SVG is rasterised
 * with resvg's WebAssembly build, so no native binaries and no system fonts.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import opentype from 'opentype.js';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { layoutStack, PART_DIMS, SHAFT_R } from '../hero/partSpecs';
import { profile2d } from '../hero/profiles2d';
import { heroProjects, isTodo, itemNo, site, TOTAL_SHEETS, sheetOf, type Project } from './data';
import { getRev } from './rev';

export const OG_W = 1200;
export const OG_H = 630;

const C = {
  bg: '#0b2545',
  sunken: '#091f3b',
  ink: '#e8f1ff',
  muted: '#a9bfdd',
  accent: '#5bc0eb',
  line: 'rgba(232,241,255,0.55)',
  faint: 'rgba(232,241,255,0.22)',
  gridMinor: 'rgba(91,192,235,0.07)',
  gridMajor: 'rgba(91,192,235,0.15)',
};

/* ---------- fonts → outlines ---------- */

const require = createRequire(import.meta.url);

function loadFont(pkg: string, file: string): opentype.Font {
  const dir = path.dirname(require.resolve(`${pkg}/package.json`));
  const buf = fs.readFileSync(path.join(dir, 'files', file));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

const FONTS = {
  mono: loadFont('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff'),
  monoBold: loadFont('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff'),
  sans: loadFont('@fontsource/ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'),
  sansBold: loadFont('@fontsource/ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff'),
};
type FontKey = keyof typeof FONTS;

interface TextOpts {
  font?: FontKey;
  size: number;
  fill?: string;
  /** letter spacing in em */
  tracking?: number;
  anchor?: 'start' | 'middle' | 'end';
}

function measure(str: string, o: TextOpts): number {
  const font = FONTS[o.font ?? 'mono'];
  const scale = o.size / font.unitsPerEm;
  let w = 0;
  for (const ch of str) w += (font.charToGlyph(ch).advanceWidth ?? 0) * scale + (o.tracking ?? 0) * o.size;
  return w;
}

/** Text as an SVG <path> (baseline at y). */
function text(str: string, x: number, y: number, o: TextOpts): string {
  const font = FONTS[o.font ?? 'mono'];
  const scale = o.size / font.unitsPerEm;
  const w = measure(str, o);
  let cx = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
  let d = '';
  for (const ch of str) {
    const g = font.charToGlyph(ch);
    d += g.getPath(cx, y, o.size).toPathData(2);
    cx += (g.advanceWidth ?? 0) * scale + (o.tracking ?? 0) * o.size;
  }
  return `<path d="${d}" fill="${o.fill ?? C.ink}"/>`;
}

/** Greedy word wrap to a pixel width; returns at most `maxLines` lines (ellipsis on overflow). */
function wrap(str: string, width: number, o: TextOpts, maxLines: number): string[] {
  const words = str.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next, o) <= width || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && measure(`${last}…`, o) > width) last = last.replace(/\s*\S+$/, '');
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/* ---------- sheet chrome ---------- */

const G = 24; // inner border inset

function sheetChrome(): string {
  let grid = '';
  for (let x = 20; x < OG_W; x += 20) grid += `M${x - 0.5} 0V${OG_H}`;
  for (let y = 20; y < OG_H; y += 20) grid += `M0 ${y - 0.5}H${OG_W}`;
  let major = '';
  for (let x = 100; x < OG_W; x += 100) major += `M${x - 0.5} 0V${OG_H}`;
  for (let y = 100; y < OG_H; y += 100) major += `M0 ${y - 0.5}H${OG_W}`;

  const iw = OG_W - G * 2;
  const ih = OG_H - G * 2;
  let zones = '';
  let ticks = '';
  for (let c = 0; c < 6; c++) {
    const cx = G + (iw * (c + 0.5)) / 6;
    zones += text(String(c + 1), cx, 20, { size: 10, fill: C.muted, anchor: 'middle' });
    zones += text(String(c + 1), cx, OG_H - 11, { size: 10, fill: C.muted, anchor: 'middle' });
    if (c > 0) {
      const x = G + (iw * c) / 6;
      ticks += `M${x} 8V${G}M${x} ${OG_H - G}V${OG_H - 8}`;
    }
  }
  for (let r = 0; r < 4; r++) {
    const cy = G + (ih * (r + 0.5)) / 4 + 3.5;
    zones += text('ABCD'[r], 16, cy, { size: 10, fill: C.muted, anchor: 'middle' });
    zones += text('ABCD'[r], OG_W - 16, cy, { size: 10, fill: C.muted, anchor: 'middle' });
    if (r > 0) {
      const y = G + (ih * r) / 4;
      ticks += `M8 ${y}H${G}M${OG_W - G} ${y}H${OG_W - 8}`;
    }
  }

  return `
  <rect width="${OG_W}" height="${OG_H}" fill="${C.bg}"/>
  <path d="${grid}" stroke="${C.gridMinor}" stroke-width="1"/>
  <path d="${major}" stroke="${C.gridMajor}" stroke-width="1"/>
  <rect x="8.5" y="8.5" width="${OG_W - 17}" height="${OG_H - 17}" fill="none" stroke="${C.faint}"/>
  <rect x="${G}" y="${G}" width="${iw}" height="${ih}" fill="none" stroke="${C.ink}" stroke-width="1.5"/>
  <path d="${ticks}" stroke="${C.faint}"/>
  <path d="M${OG_W / 2} ${G}v10M${OG_W / 2} ${OG_H - G}v-10M${G} ${OG_H / 2}h10M${OG_W - G} ${OG_H / 2}h-10" stroke="${C.ink}" stroke-width="2"/>
  ${zones}`;
}

/** A title-block cell: small label + value. */
function cell(x: number, y: number, label: string, value: string, o: Partial<TextOpts> = {}): string {
  return (
    text(label.toUpperCase(), x + 12, y + 20, { size: 10, fill: C.muted, tracking: 0.08 }) +
    text(value, x + 12, y + 46, { size: 17, fill: C.ink, tracking: 0.04, ...o })
  );
}

/* ---------- part drawings ---------- */

function partPaths(prof: ReturnType<typeof profile2d>, sw: number): string {
  let s = '';
  if (prof.body) s += `<path d="${prof.body}" fill="${C.sunken}" stroke="${C.ink}" stroke-width="${sw * 1.4}" stroke-linejoin="round"/>`;
  for (const d of prof.edges) s += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${sw}"/>`;
  for (const d of prof.hidden)
    s += `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="${sw}" stroke-dasharray="${sw * 6} ${sw * 4}"/>`;
  return s;
}

function balloon(cx: number, cy: number, n: string, r = 17): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.bg}" stroke="${C.ink}" stroke-width="1.4"/>` +
    text(n, cx, cy + 5.5, { font: 'monoBold', size: 15, anchor: 'middle' })
  );
}

/** Featured parts exploded along a horizontal axis, balloons above (home image). */
function assemblyView(x0: number, x1: number, axisY: number, maxH: number): string {
  const layout = layoutStack(heroProjects.map((p) => p.part));
  const span = layout.explodedHeight + 0.6;
  const s = Math.min((x1 - x0) / span, maxH / (layout.maxR * 2));
  const cx = (x0 + x1) / 2;
  const sw = 1 / s;
  // rotate(-90): drawing y (down the stack) → screen x (left to right)
  let g = `<g transform="translate(${cx} ${axisY}) rotate(-90) scale(${s})">`;
  g += `<rect x="${-SHAFT_R}" y="${-layout.shaftLength / 2}" width="${SHAFT_R * 2}" height="${layout.shaftLength}" fill="${C.sunken}" stroke="${C.line}" stroke-width="${sw}"/>`;
  layout.items.forEach((item) => {
    g += partPaths(profile2d(item.kind, item.dims, -item.yExploded), sw);
  });
  g += '</g>';

  // centre line (dash-dot) along the axis
  const half = (span * s) / 2 + 14;
  let out = `<path d="M${cx - half} ${axisY}H${cx + half}" stroke="${C.line}" stroke-dasharray="22 5 3 5"/>` + g;

  // balloons + leaders above each part
  const top = axisY - layout.maxR * s - 34;
  layout.items.forEach((item, i) => {
    const px = cx - item.yExploded * s;
    const py = axisY - item.dims.r * 0.78 * s;
    out += `<path d="M${px} ${py}V${top + 17}" stroke="${C.ink}" stroke-width="1"/>`;
    out += `<circle cx="${px}" cy="${py}" r="2.5" fill="${C.ink}"/>`;
    out += balloon(px, top, String(itemNo(heroProjects[i])));
  });
  return out;
}

/** One part, side elevation, centred in a box (project images). */
function detailView(p: Project, bx: number, by: number, bw: number, bh: number): string {
  const dims = PART_DIMS[p.part] ?? PART_DIMS.gear;
  const prof = profile2d(p.part, dims, 0);
  const s = Math.min(bw / (dims.r * 2 + 0.8), bh / (dims.h + 0.6));
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const sw = 1 / s;
  let out = `<path d="M${cx} ${cy - (dims.h / 2) * s - 26}V${cy + (dims.h / 2) * s + 26}" stroke="${C.line}" stroke-dasharray="22 5 3 5"/>`;
  out += `<g transform="translate(${cx} ${cy}) scale(${s})">${partPaths(prof, sw)}</g>`;
  // overall width dimension under the part
  const dy = cy + (dims.h / 2) * s + 22;
  const xl = cx - dims.r * s;
  const xr = cx + dims.r * s;
  out += `<path d="M${xl} ${dy - 8}V${dy + 8}M${xr} ${dy - 8}V${dy + 8}M${xl} ${dy}H${xr}" stroke="${C.line}"/>`;
  out += `<path d="M${xl} ${dy}l9 -3.5v7zM${xr} ${dy}l-9 -3.5v7z" fill="${C.line}"/>`;
  out += text(`PART · ${p.part.toUpperCase()}`, cx, dy + 30, { size: 13, fill: C.muted, tracking: 0.08, anchor: 'middle' });
  // balloon + leader to the right
  const bxp = cx + dims.r * s + 70;
  const byp = cy - (dims.h / 2) * s - 10;
  out += `<path d="M${cx + dims.r * 0.7 * s} ${cy}L${bxp - 12} ${byp + 12}" stroke="${C.ink}"/>`;
  out += `<circle cx="${cx + dims.r * 0.7 * s}" cy="${cy}" r="2.5" fill="${C.ink}"/>`;
  out += balloon(bxp, byp, String(itemNo(p)), 20);
  return out;
}

/* ---------- compositions ---------- */

const host = 'vismaychandra.com';
const clean = (s: string) => (isTodo(s) ? '' : s);

function homeSvg(): string {
  const tbX = 400;
  const tbY = 384;
  const tbW = OG_W - G - tbX;
  const tbH = OG_H - G - tbY;
  const r1 = 150;
  const colW = tbW / 4;
  let tb = `<rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="${C.bg}" stroke="${C.ink}" stroke-width="1.5"/>`;
  tb += `<path d="M${tbX} ${tbY + r1}H${tbX + tbW}` + [1, 2, 3].map((i) => `M${tbX + colW * i} ${tbY + r1}V${tbY + tbH}`).join('') + `" stroke="${C.line}"/>`;
  tb += text('TITLE · PORTFOLIO ASSEMBLY', tbX + 16, tbY + 26, { size: 11, fill: C.muted, tracking: 0.08 });
  tb += text(site.name, tbX + 14, tbY + 92, { font: 'sansBold', size: 58 });
  tb += text(site.role.toUpperCase(), tbX + 16, tbY + 128, { size: 19, fill: C.accent, tracking: 0.04 });
  const cells: [string, string][] = [
    ['Sheet', `1 OF ${TOTAL_SHEETS}`],
    ['Study', 'B.TECH ME · UVCE'],
    ['Rev', getRev()],
    ['URL', host],
  ];
  cells.forEach(([l, v], i) => (tb += cell(tbX + colW * i, tbY + r1, l, v, { size: i === 3 ? 15 : 17 })));

  // bottom-left: third-angle projection symbol + note, like a real sheet
  const sx = 70;
  const sy = 540;
  const sym =
    `<path d="M${sx} ${sy - 18}L${sx + 44} ${sy - 30}V${sy + 30}L${sx} ${sy + 18}Z" fill="none" stroke="${C.ink}" stroke-width="1.4"/>` +
    `<circle cx="${sx + 96}" cy="${sy}" r="30" fill="none" stroke="${C.ink}" stroke-width="1.4"/>` +
    `<circle cx="${sx + 96}" cy="${sy}" r="16" fill="none" stroke="${C.ink}" stroke-width="1.4"/>` +
    `<path d="M${sx - 10} ${sy}H${sx + 140}M${sx + 96} ${sy - 40}V${sy + 40}" stroke="${C.line}" stroke-dasharray="14 4 2 4"/>`;
  const note =
    text('NOTES:', 64, 432, { size: 12, fill: C.muted, tracking: 0.08 }) +
    text('1. EACH PART IS A PROJECT.', 64, 454, { size: 12, fill: C.muted, tracking: 0.04 }) +
    text(`2. ${heroProjects.length} PARTS SHOWN EXPLODED.`, 64, 474, { size: 12, fill: C.muted, tracking: 0.04 });

  return svgDoc(
    sheetChrome() +
      text('VIEW 1 · GENERAL ARRANGEMENT · EXPLODED', 48, 56, { size: 13, fill: C.muted, tracking: 0.08 }) +
      assemblyView(110, 1090, 248, 190) +
      note +
      sym +
      tb,
  );
}

function projectSvg(p: Project): string {
  const tbX = 520;
  const tbY = 64;
  const tbW = OG_W - G - 40 - tbX;
  const r1 = 330;
  const rowH = 68;
  const tbH = r1 + rowH * 2;
  let tb = `<rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="${C.bg}" stroke="${C.ink}" stroke-width="1.5"/>`;
  tb += `<path d="M${tbX} ${tbY + r1}H${tbX + tbW}M${tbX} ${tbY + r1 + rowH}H${tbX + tbW}M${tbX + tbW / 2} ${tbY + r1}V${tbY + tbH}" stroke="${C.line}"/>`;
  tb += text(`DETAIL ${p.partNo} · SCALE 2:1`, tbX + 18, tbY + 34, { size: 14, fill: C.muted, tracking: 0.08 });

  const nameSize = measure(p.name, { font: 'sansBold', size: 64 }) > tbW - 40 ? 48 : 64;
  tb += text(p.name, tbX + 16, tbY + 110, { font: 'sansBold', size: nameSize });
  const tagOpts: TextOpts = { font: 'sans', size: 26, fill: C.accent };
  wrap(clean(p.tagline), tbW - 40, tagOpts, 3).forEach((line, i) => (tb += text(line, tbX + 18, tbY + 160 + i * 36, tagOpts)));
  const stack = p.stack.filter((s) => !isTodo(s)).slice(0, 3).join(' · ');
  if (stack) {
    const stackOpts: TextOpts = { size: 15, fill: C.muted, tracking: 0.04 };
    tb += text(wrap(stack.toUpperCase(), tbW - 40, stackOpts, 1)[0], tbX + 18, tbY + r1 - 22, stackOpts);
  }
  tb += cell(tbX, tbY + r1, 'Sheet', `${sheetOf(p)} OF ${TOTAL_SHEETS}`);
  tb += cell(tbX + tbW / 2, tbY + r1, 'Status', (clean(p.status) || '—').toUpperCase(), { size: 15 });
  tb += cell(tbX, tbY + r1 + rowH, 'Drawn by', site.name.toUpperCase(), { size: 15 });
  tb += cell(tbX + tbW / 2, tbY + r1 + rowH, 'URL', host, { size: 15 });

  return svgDoc(
    sheetChrome() +
      text(`${host}/projects/${p.slug}`.toUpperCase(), 48, 56, { size: 13, fill: C.muted, tracking: 0.06 }) +
      detailView(p, 70, 110, 400, 400) +
      tb,
  );
}

function svgDoc(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">${body}</svg>`;
}

/* ---------- rasterise ---------- */

// Kept on globalThis: the wasm module can be initialised only once per process,
// and the dev server re-evaluates this file on every edit.
const g = globalThis as { __vvcResvg?: Promise<void> };
function ensureWasm() {
  g.__vvcResvg ??= initWasm(fs.readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm'))).catch((e: Error) => {
    if (!/already initialized/i.test(e.message)) throw e;
  });
  return g.__vvcResvg;
}

export async function renderOg(p?: Project): Promise<Uint8Array> {
  await ensureWasm();
  const svg = p ? projectSvg(p) : homeSvg();
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: OG_W }, font: { loadSystemFonts: false } });
  const png = r.render().asPng();
  r.free();
  return png;
}
