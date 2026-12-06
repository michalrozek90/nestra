import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inspectReleaseNoteCopy } from './release-notes-style-lib.mjs';

describe('inspectReleaseNoteCopy', () => {
  it('rejects semicolons', () => {
    const result = inspectReleaseNoteCopy('Hello; world', 'English test');

    assert.ok(result.errors.some((error) => error.includes('semicolons')));
  });

  it('warns about jargon without blocking unrelated words', () => {
    const result = inspectReleaseNoteCopy('Plan your shopping lists in Nestra.', 'English test');

    assert.equal(result.errors.length, 0);
    assert.equal(result.warnings.length, 0);
  });
});
