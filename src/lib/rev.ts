import { execSync } from 'node:child_process';

/** Drawing revision: git short hash at build time, falling back to the build date. */
export function getRev(): string {
  try {
    const hash = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (hash) return hash;
  } catch {
    /* not a git checkout: fall through */
  }
  return new Date().toISOString().slice(0, 10);
}

/** Build date (YYYY-MM-DD), shown alongside the revision. */
export function getBuildDate(): string {
  return new Date().toISOString().slice(0, 10);
}
