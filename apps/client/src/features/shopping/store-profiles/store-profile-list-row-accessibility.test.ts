import { describe, expect, it } from 'vitest';

import {
  storeProfileListRowAccessibilityLabels,
  storeProfileListRowSelectionState,
} from './store-profile-list-row-accessibility';

describe('storeProfileListRowSelectionState', () => {
  it('exposes checked selection for web instead of only the selected state', () => {
    expect(
      storeProfileListRowSelectionState({
        isDisabled: false,
        isSelected: true,
      }),
    ).toEqual({
      accessibilityRole: 'radio',
      accessibilityState: { checked: true, disabled: false },
      ariaChecked: true,
    });
  });

  it('announces an unselected row as unchecked', () => {
    expect(
      storeProfileListRowSelectionState({ isDisabled: true, isSelected: false }).ariaChecked,
    ).toBe(false);
  });
});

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
