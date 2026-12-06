import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { buildCoverageReport } from './release-notes-coverage-lib.mjs';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..');
const paths = {
  coverage: 'apps/client/src/features/releases/release-notes-coverage.json',
  data: 'apps/client/src/features/releases/release-notes-data.json',
  english: 'apps/client/src/i18n/en/release-note-changes.json',
  polish: 'apps/client/src/i18n/pl/release-note-changes.json',
};

const flags = new Set(process.argv.slice(2));
const gate = flags.has('--gate');
const json = flags.has('--json');
const waiveUncovered = flags.has('--waive-uncovered');

const releaseNotesData = readJson(paths.data);
const coverageData = readJson(paths.coverage);
const englishTranslations = readJson(paths.english);
const polishTranslations = readJson(paths.polish);
const baselineVersion = releaseNotesData.released[0]?.version;

if (baselineVersion === undefined) {
  fail('No released version found in release-notes-data.json.');
}

const baselineTag = resolveTag(`v${baselineVersion}`);

if (baselineTag === undefined) {
  fail(`Could not resolve git tag for published version ${baselineVersion}.`);
}

const commits = listFirstParentCommits(baselineTag);
const report = buildCoverageReport({
  baselineTag,
  baselineVersion,
  commits,
  coverageData,
  englishTranslations,
  polishTranslations,
  releaseNotesData,
});

if (json) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  writeHumanReport(report);
}

if (gate && report.gateStatus === 'blocked' && !waiveUncovered) {
  process.stderr.write(
    'Release-note coverage gate: uncovered user-facing commits exist. Resolve curated copy or rerun with --waive-uncovered after explicit owner approval.\n',
  );
  process.exit(1);
}

process.stdout.write('Release-note coverage audit completed.\n');

function writeHumanReport(report) {
  process.stdout.write(`Baseline: ${report.baselineTag} (${report.baselineVersion})\n\n`);
  process.stdout.write('Curated Unreleased queue:\n');

  for (const category of ['new', 'fixes']) {
    const items = report.unreleased[category];

    if (items.length === 0) {
      process.stdout.write(`  ${category}: (empty)\n`);
      continue;
    }

    process.stdout.write(`  ${category}:\n`);

    for (const item of items) {
      process.stdout.write(`    - ${item.changeId}\n`);
      process.stdout.write(`      EN: ${item.english}\n`);
      process.stdout.write(`      PL: ${item.polish}\n`);
    }
  }

  if (report.uncovered.length === 0) {
    process.stdout.write('\nUncovered releasable commits: none\n');
    return;
  }

  process.stdout.write(
    '\nUncovered releasable commits (no release-notes file change in commit):\n',
  );

  for (const entry of report.uncovered) {
    const prLabel = entry.pullRequestNumber === undefined ? '' : ` PR #${entry.pullRequestNumber}`;
    process.stdout.write(`  - ${entry.shortSha}${prLabel}: ${entry.subject}\n`);
    process.stdout.write(`    suggestedChangeId: ${entry.suggestedChangeId} (${entry.category})\n`);
    process.stdout.write(`    suggestedEnglish: ${entry.suggestedEnglish}\n`);
    process.stdout.write(
      '    add: apps/client/src/features/releases/release-notes-data.json (unreleased.' +
        `${entry.category}), both release-note-changes.json files\n`,
    );
  }
}

function listFirstParentCommits(tag) {
  const logOutput = runGit(['log', `${tag}..HEAD`, '--first-parent', '--format=%H']);

  if (logOutput === undefined || logOutput.length === 0) {
    return [];
  }

  const commits = [];

  for (const sha of logOutput.split('\n').filter((line) => line.length > 0)) {
    const subject = runGit(['log', '-1', '--format=%s', sha]) ?? '';
    const body = runGit(['log', '-1', '--format=%b', sha]) ?? '';
    const changedPaths = listCommitPaths(sha);
    commits.push({ body, changedPaths, sha, subject });
  }

  return commits;
}

function listCommitPaths(sha) {
  const output = runGit(['diff-tree', '--no-commit-id', '--name-only', '-r', sha]);
  return output === undefined || output.length === 0 ? [] : output.split('\n').filter(Boolean);
}

function resolveTag(preferredTag) {
  if (runGit(['rev-parse', '--verify', `${preferredTag}^{commit}`]) !== undefined) {
    return preferredTag;
  }

  return undefined;
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(repositoryRoot, relativePath), 'utf8'));
}

function runGit(argumentsList) {
  const command = spawnSync('git', argumentsList, {
    cwd: repositoryRoot,
    encoding: 'utf8',
  });

  return command.status === 0 ? command.stdout.trim() : undefined;
}

function fail(message) {
  process.stderr.write(`Release-note coverage audit failed: ${message}\n`);
  process.exit(1);
}
