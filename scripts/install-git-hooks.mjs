#!/usr/bin/env node
/**
 * Dev-only: point this clone's git at .githooks. Must never fail pnpm install
 * (Docker, Render, CI, and partial checkouts skip or no-op).
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

function shouldSkip() {
  if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true') {
    return true;
  }
  if (process.env.RENDER === 'true' || typeof process.env.RENDER_SERVICE_ID === 'string') {
    return true;
  }
  if (process.env.DOCKER === 'true' || existsSync('/.dockerenv')) {
    return true;
  }
  return false;
}

if (shouldSkip()) {
  process.exit(0);
}

let repoRoot;
try {
  repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
  }).trim();
} catch {
  process.exit(0);
}

if (!existsSync(join(repoRoot, '.githooks', 'pre-push'))) {
  process.exit(0);
}

function readLocalHooksPath() {
  try {
    return execFileSync('git', ['config', '--get', 'core.hooksPath'], {
      cwd: repoRoot,
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

if (readLocalHooksPath() === '.githooks') {
  process.exit(0);
}

try {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
    cwd: repoRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  console.log('install-git-hooks: core.hooksPath=.githooks');
} catch {
  console.warn('install-git-hooks: could not set core.hooksPath; skipping');
}
