#!/usr/bin/env node
/**
 * Ensures Nestra git/gh operations use the personal GitHub account only.
 * Skips in GitHub Actions (CI uses its own credentials).
 *
 * Default (hook + quick): env + git email only — no network, no API tokens.
 * --with-gh: also verifies active `gh` login (one API call; run manually or before first push in a new shell).
 */
import { execFileSync } from 'node:child_process';

const ALLOWED_EMAIL = 'michalrozek90@gmail.com';
const ALLOWED_LOGIN = 'michalrozek90';
const FORBIDDEN_LOGIN = 'rozekmichal';
const withGh = process.argv.includes('--with-gh');

if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true') {
  process.exit(0);
}

function fail(message) {
  console.error(`check:git-identity: ${message}`);
  process.exit(1);
}

if (process.env.GH_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim()) {
  fail(
    'GH_TOKEN or GITHUB_TOKEN is set in this shell. Those names override gh keyring and often map to the company account. Unset them for Nestra work (company token stays in GH_TOKEN_WORK for other repos).',
  );
}

let email;
try {
  email = execFileSync('git', ['config', '--get', 'user.email'], {
    encoding: 'utf8',
  }).trim();
} catch {
  fail('git user.email is not configured in this repository.');
}

if (email !== ALLOWED_EMAIL) {
  fail(
    `git user.email must be ${ALLOWED_EMAIL} for this repository (current: ${email || '(empty)'}).`,
  );
}

if (!withGh) {
  console.log(`check:git-identity: ok (${ALLOWED_EMAIL}, no GH token in env)`);
  process.exit(0);
}

let ghLogin;
try {
  ghLogin = execFileSync('gh', ['api', 'user', '-q', '.login'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
} catch {
  fail(
    'Could not resolve active gh account (is gh logged in as michalrozek90?). Run: gh auth status',
  );
}

if (ghLogin === FORBIDDEN_LOGIN || ghLogin !== ALLOWED_LOGIN) {
  fail(
    `Active gh user must be ${ALLOWED_LOGIN} for Nestra (current: ${ghLogin}). Run: gh auth status`,
  );
}

console.log(`check:git-identity: ok (${ALLOWED_LOGIN}, ${ALLOWED_EMAIL})`);
