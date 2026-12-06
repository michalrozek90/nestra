import { getChangeIds } from './release-notes-lib.mjs';

const CONVENTIONAL_SUBJECT_PATTERN = /^(feat|fix)(\([a-z0-9-]+\))?(!)?:\s*(.+)$/i;

export function parseConventionalCommitSubject(subject) {
  if (typeof subject !== 'string') {
    return undefined;
  }

  const match = subject.trim().match(CONVENTIONAL_SUBJECT_PATTERN);

  if (match === null) {
    return undefined;
  }

  const scopeMatch = subject.match(/^(?:feat|fix)\(([a-z0-9-]+)\)/i);

  const rawDescription = match[4].trim().replace(/\s*\(#\d+\)\s*$/, '');

  return {
    breaking: match[3] === '!',
    category: match[1].toLowerCase() === 'fix' ? 'fixes' : 'new',
    description: rawDescription,
    scope: scopeMatch?.[1]?.toLowerCase(),
    type: match[1].toLowerCase(),
  };
}

export function extractIssueNumbers(subject, body) {
  const combined = `${subject}\n${body ?? ''}`;
  const numbers = new Set();

  for (const match of combined.matchAll(/(?:closes|fixes|resolves)\s+#(\d+)/gi)) {
    numbers.add(Number.parseInt(match[1], 10));
  }

  return [...numbers];
}

export function normalizeCoverageMappings(coverageData) {
  if (coverageData === undefined || !Array.isArray(coverageData.mappings)) {
    return [];
  }

  return coverageData.mappings.map((entry) => ({
    changeId: entry.changeId,
    commitShas: entry.commitShas ?? [],
    epics: entry.epics ?? [],
    issues: entry.issues ?? [],
    pullRequests: entry.pullRequests ?? [],
  }));
}

export function resolveCommitCoverage(commit, activeChangeIds, mappings) {
  if (commitTouchesReleaseNotes(commit.changedPaths)) {
    return { covered: true, reason: 'notes-file-touch' };
  }

  const pullRequestNumber = extractPullRequestNumber(commit.subject, commit.body);
  const issueNumbers = extractIssueNumbers(commit.subject, commit.body);

  for (const mapping of mappings) {
    if (!activeChangeIds.has(mapping.changeId)) {
      continue;
    }

    if (pullRequestNumber !== undefined && mapping.pullRequests.includes(pullRequestNumber)) {
      return { changeId: mapping.changeId, covered: true, reason: 'metadata-pull-request' };
    }

    if (issueNumbers.some((issueNumber) => mapping.issues.includes(issueNumber))) {
      return { changeId: mapping.changeId, covered: true, reason: 'metadata-issue' };
    }

    if (
      mapping.commitShas.some(
        (prefix) => commit.sha.startsWith(prefix) || commit.shortSha === prefix,
      )
    ) {
      return { changeId: mapping.changeId, covered: true, reason: 'metadata-commit' };
    }
  }

  return { covered: false };
}

export function extractPullRequestNumber(subject, body) {
  const combined = `${subject}\n${body ?? ''}`;
  const matches = [...combined.matchAll(/\(#(\d+)\)/g)];

  if (matches.length === 0) {
    return undefined;
  }

  return Number.parseInt(matches[matches.length - 1][1], 10);
}

export function isReleaseNotesTouchPath(relativePath) {
  return (
    relativePath === 'apps/client/src/features/releases/release-notes-data.json' ||
    relativePath === 'apps/client/src/i18n/en/release-note-changes.json' ||
    relativePath === 'apps/client/src/i18n/pl/release-note-changes.json'
  );
}

export function commitTouchesReleaseNotes(changedPaths) {
  return changedPaths.some((relativePath) => isReleaseNotesTouchPath(relativePath));
}

export function suggestChangeId({ conventional, pullRequestNumber }) {
  const scope = conventional.scope ?? 'release';
  const words = conventional.description
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 4);

  const tail =
    words.length > 0
      ? words
          .map((word, index) =>
            index === 0
              ? word.charAt(0).toLowerCase() + word.slice(1)
              : word.charAt(0).toUpperCase() + word.slice(1),
          )
          .join('')
      : 'change';

  const suffix = pullRequestNumber === undefined ? '' : String(pullRequestNumber);

  let candidate = `${scope}${tail.charAt(0).toUpperCase()}${tail.slice(1)}${suffix}`;

  candidate = candidate.replace(/[^a-zA-Z0-9]/g, '');

  if (!/^[a-z]/.test(candidate)) {
    candidate = `note${candidate}`;
  }

  return candidate.slice(0, 48);
}

export function buildUnreleasedSummary(releaseNotesData, englishTranslations, polishTranslations) {
  const summary = { new: [], fixes: [] };

  for (const category of ['new', 'fixes']) {
    for (const changeId of releaseNotesData.unreleased[category]) {
      summary[category].push({
        changeId,
        english: englishTranslations[changeId],
        polish: polishTranslations[changeId],
      });
    }
  }

  return summary;
}

export function findUncoveredReleasableCommits(
  commits,
  existingChangeIds,
  activeChangeIds,
  mappings,
) {
  const uncovered = [];
  const coveredByMetadata = [];

  for (const commit of commits) {
    const conventional = parseConventionalCommitSubject(commit.subject);

    if (conventional === undefined) {
      continue;
    }

    if (conventional.type !== 'feat' && conventional.type !== 'fix') {
      continue;
    }

    const coverage = resolveCommitCoverage(commit, activeChangeIds, mappings);

    if (coverage.covered) {
      if (coverage.reason !== 'notes-file-touch') {
        coveredByMetadata.push({
          changeId: coverage.changeId,
          reason: coverage.reason,
          sha: commit.sha,
          shortSha: commit.sha.slice(0, 7),
          subject: commit.subject,
        });
      }

      continue;
    }

    const pullRequestNumber = extractPullRequestNumber(commit.subject, commit.body);
    const suggestedChangeId = ensureUniqueChangeId(
      suggestChangeId({ conventional, pullRequestNumber }),
      existingChangeIds,
    );

    uncovered.push({
      body: commit.body,
      category: conventional.category,
      changedPaths: commit.changedPaths,
      pullRequestNumber,
      sha: commit.sha,
      shortSha: commit.sha.slice(0, 7),
      subject: commit.subject,
      suggestedChangeId,
      suggestedEnglish: conventional.description,
      suggestedPolish: conventional.description,
    });

    existingChangeIds.add(suggestedChangeId);
  }

  return { coveredByMetadata, uncovered };
}

export function buildCoverageReport({
  baselineTag,
  baselineVersion,
  commits,
  coverageData,
  englishTranslations,
  polishTranslations,
  releaseNotesData,
}) {
  const activeChangeIds = new Set(getChangeIds(releaseNotesData.unreleased));
  const existingChangeIds = new Set(activeChangeIds);
  const mappings = normalizeCoverageMappings(coverageData);
  const unreleased = buildUnreleasedSummary(
    releaseNotesData,
    englishTranslations,
    polishTranslations,
  );
  const { coveredByMetadata, uncovered } = findUncoveredReleasableCommits(
    commits,
    existingChangeIds,
    activeChangeIds,
    mappings,
  );

  return {
    baselineTag,
    baselineVersion,
    coveredByMetadata,
    gateStatus: uncovered.length === 0 ? 'clear' : 'blocked',
    uncovered,
    unreleased,
  };
}

function ensureUniqueChangeId(candidate, existingChangeIds) {
  if (!existingChangeIds.has(candidate)) {
    return candidate;
  }

  let suffix = 2;

  while (existingChangeIds.has(`${candidate}${suffix}`)) {
    suffix += 1;
  }

  return `${candidate}${suffix}`;
}
