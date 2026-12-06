#!/usr/bin/env node
/**
 * Run GitHub CLI as the Nestra personal account (NESTRA_GITHUB_TOKEN), never company GH_TOKEN.
 */
import { execFileSync } from 'node:child_process';

const ALLOWED_LOGIN = 'michalrozek90';
const token = process.env.NESTRA_GITHUB_TOKEN?.trim();

if (!token) {
  console.error('run-gh-nestra: NESTRA_GITHUB_TOKEN is not set');
  process.exit(1);
}

if (process.env.GITHUB_ACTIONS === 'true') {
  console.error('run-gh-nestra: not for CI');
  process.exit(1);
}

const env = { ...process.env };
delete env.GH_TOKEN;
delete env.GITHUB_TOKEN;
env.GH_TOKEN = token;

let login;
try {
  login = execFileSync('gh', ['api', 'user', '-q', '.login'], {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
} catch {
  console.error('run-gh-nestra: gh api user failed with NESTRA_GITHUB_TOKEN');
  process.exit(1);
}

if (login !== ALLOWED_LOGIN) {
  console.error(`run-gh-nestra: token maps to ${login}, expected ${ALLOWED_LOGIN}`);
  process.exit(1);
}

const ghArgs = process.argv.slice(2);
if (ghArgs.length === 0) {
  console.error('run-gh-nestra: pass gh arguments, e.g. pr create …');
  process.exit(1);
}

execFileSync('gh', ghArgs, { env, stdio: 'inherit' });
