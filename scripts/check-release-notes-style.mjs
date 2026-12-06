import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getChangeIds } from './release-notes-lib.mjs';
import { inspectUnreleasedTranslations } from './release-notes-style-lib.mjs';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..');

const paths = {
  data: 'apps/client/src/features/releases/release-notes-data.json',
  english: 'apps/client/src/i18n/en/release-note-changes.json',
  polish: 'apps/client/src/i18n/pl/release-note-changes.json',
};

const flags = new Set(process.argv.slice(2));
const strictWarnings = flags.has('--strict-warnings');

const releaseNotesData = readJson(paths.data);
const englishTranslations = readJson(paths.english);
const polishTranslations = readJson(paths.polish);
const unreleasedIds = getChangeIds(releaseNotesData.unreleased);

const { errors, warnings } = inspectUnreleasedTranslations(
  englishTranslations,
  polishTranslations,
  unreleasedIds,
);

for (const warning of warnings) {
  process.stderr.write(`Release-note style warning: ${warning}\n`);
}

if (errors.length > 0) {
  for (const error of errors) {
    process.stderr.write(`Release-note style error: ${error}\n`);
  }

  process.exit(1);
}

if (strictWarnings && warnings.length > 0) {
  process.stderr.write('Release-note style check failed under --strict-warnings.\n');
  process.exit(1);
}

process.stdout.write('Release-note style checks passed.\n');

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(repositoryRoot, relativePath), 'utf8'));
}
