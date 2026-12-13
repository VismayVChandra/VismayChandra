/**
 * Exploded-assembly hero (WebGL). Loaded lazily, only when capability checks pass.
 *
 * Timeline (scroll progress p of the pinned hero, scrubbed, reversible):
 *   0.00–0.10  assembled, idle rotation
 *   0.10–0.70  parts slide apart along the shaft (outer parts first), each turning ±15°
 *   0.40–0.85  dashed centre line, balloons and leader lines fade in
 *   whole run  orthographic camera zooms out so the exploded stack fits
 */
import {
  AmbientLight,
  BackSide,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { buildAxle, buildPart, type PartPiece } from './parts3d';
import { layoutStack, type PartKind } from './partSpecs';
import { emitHover, HOVER_EVENT, type HoverDetail } from './sync';

gsap.registerPlugin(ScrollTrigger);

export interface HeroPart {
  /** BOM item number (balloon label). */
  item: number;
  slug: string;
  partNo: string;
  name: string;
  tagline: string;
  stack: string[];
  part: PartKind;
  href: string;
}

interface PartObj {
  data: HeroPart;
  index: number;
  group: Group;
  yA: number;
  yE: number;
  r: number;
  delay: number;
  lines: LineMaterial[];
  hulls: ShaderMaterial[];
  solids: Mesh[];
  shaded: MeshStandardMaterial;
  balloon: HTMLAnchorElement;
  leader: SVGLineElement;
  dot: SVGCircleElement;
}

type Mode = 'drawing' | 'render';

const RENDER_PALETTE = ['#b7c0c9', '#c8a96b', '#6f97b8', '#9aa4ae', '#c97f5b', '#8fae8b'];
const AXLE_COLOR = '#aab3bc';
// Camera elevation: a little lower than true isometric (35.26°) so the sides of
// short, wide parts (and the Damaru's waist) stay readable.
const ISO_ELEV = (28 * Math.PI) / 180;
const SPIN_SPEED = 0.18; // rad/s idle rotation

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const HULL_VERT = /* glsl */ `
  uniform float uThickness;
  void main() {
    vec3 p = position + normalize(normal) * uThickness;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const HULL_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() { gl_FragColor = vec4(uColor, uOpacity); }
`;

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function currentMode(): Mode {
  return document.documentElement.dataset.mode === 'render' ? 'render' : 'drawing';
}

/**
 * Mount the scene into the hero viewport. Returns a dispose function that
 * removes everything and leaves the SVG fallback in place.
 */
export function mountHero(viewport: HTMLElement, data: HeroPart[], pinTarget: HTMLElement): () => void {
  const mount = viewport.querySelector<HTMLElement>('[data-hero-3d]')!;
  const overlay = viewport.querySelector<SVGSVGElement>('[data-hero-leaders]')!;
  const balloonLayer = viewport.querySelector<HTMLElement>('[data-hero-balloons]')!;
  const callout = viewport.querySelector<HTMLElement>('[data-hero-callout]')!;

  /* ---------- renderer / camera ---------- */
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.classList.add('hero-canvas');
  mount.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const camDir = new Vector3(Math.cos(ISO_ELEV) * Math.SQRT1_2, Math.sin(ISO_ELEV), Math.cos(ISO_ELEV) * Math.SQRT1_2);
  const camTarget = new Vector3();
  const camRight = new Vector3(); // screen-right direction in world space

  const hemi = new HemisphereLight(0xffffff, 0x8a8f96, 1.6);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 8, 3);
  const amb = new AmbientLight(0xffffff, 0.25);
  scene.add(hemi, sun, amb);

  /* ---------- assembly ---------- */
  const layout = layoutStack(data.map((d) => d.part));
  const assembly = new Group();
  scene.add(assembly);

  const allLineMats: LineMaterial[] = [];
  const allHullMats: ShaderMaterial[] = [];
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const pickables: Mesh[] = [];

  const occluder = new MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  materials.push(occluder);

  function buildPieces(pieces: PartPiece[], target: Group) {
    const lines: LineMaterial[] = [];
    const hulls: ShaderMaterial[] = [];
    const solids: Mesh[] = [];
    const lineMat = new LineMaterial({ color: 0xffffff, linewidth: 1.25, worldUnits: false, transparent: true });
    const hullMat = new ShaderMaterial({
      vertexShader: HULL_VERT,
      fragmentShader: HULL_FRAG,
      side: BackSide,
      transparent: true,
      uniforms: { uThickness: { value: 0.01 }, uColor: { value: new Color() }, uOpacity: { value: 1 } },
    });
    lines.push(lineMat);
    hulls.push(hullMat);
    materials.push(lineMat, hullMat);

    for (const piece of pieces) {
      geometries.push(piece.geometry);
      const solid = new Mesh(piece.geometry, occluder);
      solid.renderOrder = 0;
      target.add(solid);
      solids.push(solid);

      const edges = new EdgesGeometry(piece.geometry, piece.edgeAngle);
      const lsg = new LineSegmentsGeometry().fromEdgesGeometry(edges);
      edges.dispose();
      geometries.push(lsg);
      const seg = new LineSegments2(lsg, lineMat);
      seg.renderOrder = 2;
      target.add(seg);

      if (piece.silhouette) {
        const hull = new Mesh(piece.geometry, hullMat);
        hull.renderOrder = 1;
        target.add(hull);
      }
    }
    allLineMats.push(...lines);
    allHullMats.push(...hulls);
    return { lines, hulls, solids };
  }

  // Central axle (not a project, not pickable)
  const axleGroup = new Group();
  const axleShaded = new MeshStandardMaterial({ color: AXLE_COLOR, metalness: 0.35, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  materials.push(axleShaded);
  const axle = buildPieces(buildAxle(layout.shaftLength), axleGroup);
  assembly.add(axleGroup);

  // Balloon overlay elements (real links: keyboard reachable)
  const svgNS = 'http://www.w3.org/2000/svg';
  const mid = (data.length - 1) / 2;
  const maxDist = Math.max(mid, 0.5);

  const parts: PartObj[] = data.map((d, i) => {
    const item = layout.items[i];
    const group = new Group();
    const shaded = new MeshStandardMaterial({
      color: RENDER_PALETTE[i % RENDER_PALETTE.length],
      metalness: 0.3,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    materials.push(shaded);
    const built = buildPieces(buildPart(item.kind, item.dims), group);
    built.solids.forEach((s) => {
      s.userData.slug = d.slug;
      pickables.push(s);
    });
    group.position.y = item.yAssembled;
    assembly.add(group);

    const a = document.createElement('a');
    a.className = 'h-balloon';
    a.href = d.href;
    a.dataset.slug = d.slug;
    a.textContent = String(d.item);
    a.setAttribute('aria-label', `Item ${d.item}: ${d.name}, open detail sheet`);
    balloonLayer.appendChild(a);

    const leader = document.createElementNS(svgNS, 'line');
    leader.setAttribute('class', 'h-leader');
    leader.dataset.slug = d.slug;
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('class', 'h-dot');
    dot.setAttribute('r', '2.5');
    dot.dataset.slug = d.slug;
    overlay.append(leader, dot);

    // Outer parts move first: delay grows towards the middle of the stack.
    const delay = (1 - Math.abs(i - mid) / maxDist) * 0.35;

    return {
      data: d,
      index: i,
      group,
      yA: item.yAssembled,
      yE: item.yExploded,
      r: item.dims.r,
      delay,
      lines: built.lines,
      hulls: built.hulls,
      solids: built.solids,
      shaded,
      balloon: a,
      leader,
      dot,
    };
  });

  // Dashed centre line along the axis
  const half = layout.explodedHeight / 2 + 0.9;
  const centreGeom = new LineGeometry();
  centreGeom.setPositions([0, -half, 0, 0, half, 0]);
  geometries.push(centreGeom);
  const centreMat = new LineMaterial({
    color: 0xffffff,
    linewidth: 1,
    worldUnits: false,
    dashed: true,
    dashSize: 0.32,
    gapSize: 0.12,
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  materials.push(centreMat);
  const centre = new Line2(centreGeom, centreMat);
  centre.computeLineDistances();
  centre.renderOrder = 3;
  scene.add(centre); // not in `assembly`: it should not spin

  /* ---------- colours / modes ---------- */
  let mode: Mode = currentMode();
  // "cad" easter egg: full wireframe, i.e. hidden-line removal switched off.
  let cad = document.documentElement.classList.contains('cad');
  let hovered: string | null = null;
  const inkColor = new Color();
  const accentColor = new Color();

  function applyMode(next: Mode) {
    mode = next;
    inkColor.set(cssVar('--ink', '#e8f1ff'));
    accentColor.set(cssVar('--accent', '#5bc0eb'));
    const shaded = mode === 'render' && !cad;
    const lineOpacity = cad ? 0.8 : mode === 'render' ? 0.55 : 1;

    for (const p of parts) {
      p.solids.forEach((s) => (s.material = shaded ? p.shaded : occluder));
    }
    axle.solids.forEach((s) => (s.material = shaded ? axleShaded : occluder));
    for (const m of allLineMats) {
      m.opacity = lineOpacity;
      m.depthTest = !cad;
    }
    // Silhouette hulls only make sense with hidden lines removed.
    for (const m of allHullMats) m.uniforms.uOpacity.value = cad ? 0 : lineOpacity;
    centreMat.color.copy(inkColor);
    applyHighlight();
  }

  function applyHighlight() {
    const set = (lines: LineMaterial[], hulls: ShaderMaterial[], on: boolean) => {
      for (const m of lines) {
        m.color.copy(on ? accentColor : inkColor);
        m.linewidth = on ? 2 : 1.25;
      }
      for (const m of hulls) m.uniforms.uColor.value.copy(on ? accentColor : inkColor);
    };
    set(axle.lines, axle.hulls, false);
    for (const p of parts) {
      const on = p.data.slug === hovered;
      set(p.lines, p.hulls, on);
      if (mode === 'render') p.shaded.emissive.set(on ? accentColor : 0x000000).multiplyScalar(on ? 0.25 : 0);
    }
  }

  function setHovered(slug: string | null) {
    if (slug === hovered) return;
    hovered = slug;
    applyHighlight();
    requestFrame();
  }

  const onMode = () => {
    applyMode(currentMode());
    requestFrame();
  };
  document.addEventListener('vvc:mode', onMode);
  const onCad = (e: Event) => {
    cad = !!(e as CustomEvent<{ on: boolean }>).detail?.on;
    applyMode(currentMode());
    requestFrame();
  };
  document.addEventListener('vvc:cad', onCad);

  const onExternalHover = (e: Event) => {
    const { slug, source } = (e as CustomEvent<HoverDetail>).detail;
    if (source === 'scene') return;
    setHovered(slug);
    if (!slug) hideCallout();
  };
  document.addEventListener(HOVER_EVENT, onExternalHover);

  /* ---------- loop state (declared before anything can request a frame) ---------- */
  let ready = false; // set once setup is complete; frames before that are skipped
  let visible = true;
  let running = false;
  let last = performance.now();
  let spin = 0.6;
  const tmp = new Vector3();

  /* ---------- sizing ---------- */
  let width = 1;
  let height = 1;

  function resize() {
    const rect = mount.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
    for (const m of [...allLineMats, centreMat]) m.resolution.set(width, height);
    requestFrame();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  /* ---------- scroll-driven explode ---------- */
  const state = { p: 0 };
  const trigger = ScrollTrigger.create({
    trigger: pinTarget,
    start: 'center center',
    end: '+=120%',
    pin: true,
    scrub: 0.6,
    onUpdate: (self) => {
      state.p = self.progress;
      requestFrame();
    },
  });

  /* ---------- camera focus (click) ---------- */
  const focus = { zoom: 1, x: 0, y: 0 };
  let navigating = false;

  function flyTo(p: PartObj, href: string) {
    if (navigating) return;
    navigating = true;
    hideCallout();
    const worldY = p.group.position.y;
    gsap.to(focus, {
      zoom: 2.4,
      y: worldY,
      duration: 0.65,
      ease: 'power2.inOut',
      onUpdate: requestFrame,
      onComplete: () => {
        window.location.href = href;
      },
    });
  }

  // Reset if the page is restored from the back/forward cache.
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) {
      navigating = false;
      focus.zoom = 1;
      focus.y = 0;
      requestFrame();
    }
  };
  window.addEventListener('pageshow', onPageShow);

  /* ---------- picking / hover / click ---------- */
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  let pointer: { x: number; y: number } | null = null;
  let pickDirty = false;

  const canvas = renderer.domElement;
  const onMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    pickDirty = true;
    requestFrame();
  };
  const onLeave = () => {
    pointer = null;
    canvas.style.cursor = '';
    if (hovered) emitHover(null, 'scene');
    setHovered(null);
    hideCallout();
  };
  const onClick = () => {
    if (!hovered) return;
    const p = parts.find((q) => q.data.slug === hovered);
    if (p) flyTo(p, p.data.href);
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);

  function pick() {
    pickDirty = false;
    if (!pointer) return;
    ndc.set((pointer.x / width) * 2 - 1, -(pointer.y / height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    const slug = (hit?.object.userData.slug as string | undefined) ?? null;
    canvas.style.cursor = slug ? 'pointer' : '';
    if (slug !== hovered) {
      emitHover(slug, 'scene');
      setHovered(slug);
    }
    if (slug) showCallout(parts.find((q) => q.data.slug === slug)!, pointer.x, pointer.y);
    else hideCallout();
  }

  // Balloons: hover/focus highlight, click flies the camera (modifier-click opens normally)
  const balloonHandlers: [HTMLElement, string, EventListener][] = [];
  for (const p of parts) {
    const on = (type: string, fn: EventListener) => {
      p.balloon.addEventListener(type, fn);
      balloonHandlers.push([p.balloon, type, fn]);
    };
    const enter = () => {
      emitHover(p.data.slug, 'balloon');
      setHovered(p.data.slug);
    };
    const leave = () => {
      emitHover(null, 'balloon');
      setHovered(null);
    };
    on('pointerenter', enter);
    on('pointerleave', leave);
    on('focus', enter);
    on('blur', leave);
    on('click', ((e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      flyTo(p, p.data.href);
    }) as EventListener);
  }

  /* ---------- callout card ---------- */
  function showCallout(p: PartObj, x: number, y: number) {
    if (callout.dataset.slug !== p.data.slug) {
      callout.dataset.slug = p.data.slug;
      callout.querySelector('[data-c-no]')!.textContent = `${String(p.data.item).padStart(2, '0')} · ${p.data.partNo}`;
      callout.querySelector('[data-c-name]')!.textContent = p.data.name;
      callout.querySelector('[data-c-tag]')!.textContent = p.data.tagline;
      callout.querySelector('[data-c-stack]')!.textContent = p.data.stack.join(' · ');
    }
    callout.hidden = false;
    const cw = callout.offsetWidth;
    const ch = callout.offsetHeight;
    const left = Math.min(Math.max(8, x + 18), width - cw - 8);
    const top = Math.min(Math.max(8, y + 18), height - ch - 8);
    callout.style.transform = `translate(${left}px, ${top}px)`;
  }

  function hideCallout() {
    callout.hidden = true;
  }

  /* ---------- render loop (on demand + while spinning) ---------- */

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  io.observe(viewport);

  const onVisibility = () => updateLoop();
  document.addEventListener('visibilitychange', onVisibility);

  function updateLoop() {
    const shouldRun = visible && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    last = performance.now();
    renderer.setAnimationLoop(running ? frame : null);
  }

  function requestFrame() {
    if (ready && !running) frame(performance.now());
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (pickDirty) pick();

    const p = state.p;
    const explode = clamp01((p - 0.1) / 0.6);
    const reveal = smooth(0.4, 0.85, p);

    // idle spin, slowed right down while a part is hovered so it's easy to click
    if (!navigating) spin += dt * SPIN_SPEED * (hovered ? 0.15 : 1);
    assembly.rotation.y = spin;

    for (const part of parts) {
      const t = easeInOutCubic(clamp01((explode - part.delay) / (1 - 0.35)));
      part.group.position.y = part.yA + (part.yE - part.yA) * t;
      part.group.rotation.y = (part.index % 2 ? -1 : 1) * 0.26 * t;
    }

    // camera: orthographic iso view, frustum eases out to fit the exploded stack
    const e = easeInOutCubic(explode);
    const stackH = layout.assembledHeight + (layout.explodedHeight - layout.assembledHeight) * e;
    const halfH = (stackH * Math.cos(ISO_ELEV) + layout.maxR * 2 * Math.sin(ISO_ELEV)) / 2 + 0.55;
    const aspect = width / height;
    // leave room on the right for the balloon column
    const halfFit = Math.max(halfH, ((layout.maxR * 2.4) / aspect) * 0.62);
    const zoomed = halfFit / focus.zoom;
    camera.top = zoomed;
    camera.bottom = -zoomed;
    camera.left = -zoomed * aspect;
    camera.right = zoomed * aspect;
    camTarget.set(0, focus.y, 0);
    // shift the assembly left so balloons fit on the right
    camRight.set(camDir.z, 0, -camDir.x).normalize();
    camTarget.addScaledVector(camRight, zoomed * aspect * 0.18 * reveal);
    camera.position.copy(camTarget).addScaledVector(camDir, 20);
    camera.lookAt(camTarget);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // silhouette hull thickness: ~1.25 css px in world units
    const worldPerPx = (zoomed * 2) / height;
    for (const m of allHullMats) m.uniforms.uThickness.value = worldPerPx * 1.25;

    viewport.classList.toggle('is-exploding', p > 0.03);

    centreMat.opacity = reveal * (mode === 'render' ? 0.5 : 0.75);
    centre.visible = reveal > 0.01;

    // balloons + leaders
    const bx = width - 30;
    for (const part of parts) {
      tmp.set(0, part.group.position.y, 0).addScaledVector(camRight, part.r * 0.8).project(camera);
      const ax = (tmp.x * 0.5 + 0.5) * width;
      const ay = (-tmp.y * 0.5 + 0.5) * height;
      const show = reveal > 0.02;
      part.balloon.style.transform = `translate(${bx}px, ${ay}px) translate(-50%, -50%)`;
      part.balloon.style.opacity = String(reveal);
      part.balloon.style.visibility = show ? 'visible' : 'hidden';
      part.leader.setAttribute('x1', ax.toFixed(1));
      part.leader.setAttribute('y1', ay.toFixed(1));
      part.leader.setAttribute('x2', (bx - 14).toFixed(1));
      part.leader.setAttribute('y2', ay.toFixed(1));
      part.leader.style.opacity = String(reveal);
      part.dot.setAttribute('cx', ax.toFixed(1));
      part.dot.setAttribute('cy', ay.toFixed(1));
      part.dot.style.opacity = String(reveal);
    }

    renderer.render(scene, camera);
  }

  ready = true;
  applyMode(mode);
  updateLoop();
  frame(performance.now());

  // Fade the canvas in over the SVG fallback once the first frame exists.
  viewport.classList.add('is-3d');

  /* ---------- teardown ---------- */
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    trigger.kill(true);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('vvc:mode', onMode);
    document.removeEventListener('vvc:cad', onCad);
    document.removeEventListener(HOVER_EVENT, onExternalHover);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pageshow', onPageShow);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('click', onClick);
    for (const [el, type, fn] of balloonHandlers) el.removeEventListener(type, fn);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    balloonLayer.replaceChildren();
    overlay.replaceChildren();
    hideCallout();
    viewport.classList.remove('is-3d');
  }

  return dispose;
}
