#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
}).trim();

if (!existsSync(join(repoRoot, '.githooks', 'pre-push'))) {
  console.warn('install-git-hooks: .githooks/pre-push missing; skipping');
  process.exit(0);
}

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

console.log('install-git-hooks: core.hooksPath=.githooks');
