// The game's version number, e.g. 0.1.7: MAJOR.MINOR from release.json, and the last number is how
// many changes have been merged into main since release.json's "since" commit (which is X.Y.0).
// Used by the build (shown at the bottom of the title cards) and by the workflow that tags releases.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const ROOT = new URL('..', import.meta.url);

export function gameVersion() {
  const rel = JSON.parse(readFileSync(new URL('release.json', ROOT), 'utf8'));
  let n = null;
  try {
    n = Number(execSync(`git rev-list --count --first-parent ${rel.since}..HEAD`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim());
  } catch { /* no git, or a shallow copy without that commit */ }
  return Number.isFinite(n) && n !== null ? `${rel.version}.${n}` : `${rel.version}.x`;
}

// `node version.mjs` prints it (the workflow uses this for the tag).
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) console.log(gameVersion());
