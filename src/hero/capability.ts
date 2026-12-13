/**
 * Decide whether to run the WebGL hero. Capability detection only, no UA sniffing.
 * Anything that fails keeps the static SVG exploded view.
 */
export const WEBGL_MEDIA = '(pointer: fine) and (min-width: 900px) and (prefers-reduced-motion: no-preference)';

interface NavigatorHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

export function canUseWebGL(): boolean {
  if (!window.matchMedia(WEBGL_MEDIA).matches) return false;

  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) return false;
  if (nav.deviceMemory && nav.deviceMemory < 4) return false;

  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    // A software rasteriser can't hold 60 fps: treat it as low power.
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software/i.test(renderer)) return false;
  } catch {
    return false;
  }
  return true;
}
