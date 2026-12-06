#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true') {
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
  console.warn('install-git-hooks: .githooks/pre-push missing; skipping');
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

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

console.log('install-git-hooks: core.hooksPath=.githooks');
