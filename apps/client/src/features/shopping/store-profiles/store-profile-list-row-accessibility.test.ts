import { describe, expect, it } from 'vitest';

import { storeProfileListRowAccessibilityLabels } from './store-profile-list-row-accessibility';

describe('storeProfileListRowAccessibilityLabels', () => {
  it('names each action together with the profile', () => {
    expect(
      storeProfileListRowAccessibilityLabels({
        deleteLabel: 'Delete profile',
        profileName: 'Lidl',
        renameLabel: 'Rename profile',
      }),
    ).toEqual({
      rename: 'Rename profile, Lidl',
      delete: 'Delete profile, Lidl',
    });
  });
});
