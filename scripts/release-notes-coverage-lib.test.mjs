import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildCoverageReport,
  commitTouchesReleaseNotes,
  findUncoveredReleasableCommits,
  parseConventionalCommitSubject,
  suggestChangeId,
} from './release-notes-coverage-lib.mjs';

describe('parseConventionalCommitSubject', () => {
  it('parses scoped feat commits', () => {
    const parsed = parseConventionalCommitSubject(
      'feat(shopping): You can browse and edit shopping presets (#210)',
    );

    assert.deepEqual(parsed, {
      breaking: false,
      category: 'new',
      description: 'You can browse and edit shopping presets',
      scope: 'shopping',
      type: 'feat',
    });
  });

  it('parses fix commits', () => {
    const parsed = parseConventionalCommitSubject('fix(auth): Sign-in waits on slow startup');

    assert.equal(parsed?.type, 'fix');
    assert.equal(parsed?.category, 'fixes');
  });
});

describe('findUncoveredReleasableCommits', () => {
  it('flags feat commits without release-note file touches', () => {
    const { uncovered } = findUncoveredReleasableCommits(
      [
        {
          body: '',
          changedPaths: ['apps/client/src/features/shopping/home.tsx'],
          sha: 'a'.repeat(40),
          subject: 'feat(shopping): New preset browsing UI (#210)',
        },
      ],
      new Set(['existingNote']),
      new Set(['existingNote']),
      [],
    );

    assert.equal(uncovered.length, 1);
    assert.match(uncovered[0].suggestedChangeId, /^shopping/);
  });

  it('skips commits that already touched release-notes files', () => {
    const { uncovered } = findUncoveredReleasableCommits(
      [
        {
          body: '',
          changedPaths: ['apps/client/src/features/releases/release-notes-data.json'],
          sha: 'b'.repeat(40),
          subject: 'feat(shopping): Added curated release note',
        },
      ],
      new Set(),
      new Set(),
      [],
    );

    assert.equal(uncovered.length, 0);
  });
});

describe('buildCoverageReport', () => {
  it('marks gate clear when no uncovered commits exist', () => {
    const report = buildCoverageReport({
      baselineTag: 'v0.3.0',
      baselineVersion: '0.3.0',
      commits: [],
      coverageData: { schemaVersion: 1, mappings: [] },
      englishTranslations: { quietFirstLaunch: 'EN copy' },
      polishTranslations: { quietFirstLaunch: 'PL copy' },
      releaseNotesData: {
        unreleased: { new: ['quietFirstLaunch'], fixes: [] },
        released: [
          { version: '0.3.0', releaseDate: '2026-08-27', changes: { new: ['x'], fixes: [] } },
        ],
      },
    });

    assert.equal(report.gateStatus, 'clear');
    assert.equal(report.unreleased.new[0].english, 'EN copy');
  });
});

describe('commitTouchesReleaseNotes', () => {
  it('detects release-note paths', () => {
    assert.equal(
      commitTouchesReleaseNotes(['apps/client/src/i18n/pl/release-note-changes.json']),
      true,
    );
    assert.equal(commitTouchesReleaseNotes(['README.md']), false);
  });
});

describe('metadata coverage', () => {
  it('treats commits as covered when pull request maps to an active changeId', () => {
    const { uncovered, coveredByMetadata } = findUncoveredReleasableCommits(
      [
        {
          body: '',
          changedPaths: ['apps/client/src/features/shopping/presets.ts'],
          sha: 'c'.repeat(40),
          subject: 'feat(shopping): Preset browsing (#210)',
        },
      ],
      new Set(['shoppingModule']),
      new Set(['shoppingModule']),
      [
        {
          changeId: 'shoppingModule',
          epics: [150],
          issues: [],
          pullRequests: [210],
        },
      ],
    );

    assert.equal(uncovered.length, 0);
    assert.equal(coveredByMetadata.length, 1);
    assert.equal(coveredByMetadata[0].changeId, 'shoppingModule');
  });
});

describe('suggestChangeId', () => {
  it('builds camelCase ids from scope and description', () => {
    const changeId = suggestChangeId({
      conventional: {
        description: 'You can browse presets',
        scope: 'shopping',
      },
      pullRequestNumber: 210,
    });

    assert.match(changeId, /^shopping/);
    assert.ok(changeId.includes('210'));
  });
});
