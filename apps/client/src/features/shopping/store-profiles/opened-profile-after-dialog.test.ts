import { describe, expect, it } from 'vitest';

import { nextOpenedProfileIdAfterDialog } from './opened-profile-after-dialog';

const opened = 'profile-a';
const other = 'profile-b';
const created = 'profile-new';

describe('nextOpenedProfileIdAfterDialog', () => {
  it('opens a newly created profile', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'saved',
        changedProfileId: created,
        commandKind: 'create',
        openedProfileId: opened,
        visibleOpenedProfileId: opened,
      }),
    ).toBe(created);
  });

  it('keeps the open profile when another row is renamed', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'saved',
        changedProfileId: other,
        commandKind: 'rename',
        openedProfileId: opened,
        visibleOpenedProfileId: opened,
      }),
    ).toBe(opened);
  });

  it('keeps the implicit default when another row is renamed', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'saved',
        changedProfileId: other,
        commandKind: 'rename',
        openedProfileId: null,
        visibleOpenedProfileId: opened,
      }),
    ).toBeNull();
  });

  it('keeps the open profile when another row is deleted', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'deleted',
        changedProfileId: other,
        commandKind: 'delete',
        openedProfileId: opened,
        visibleOpenedProfileId: opened,
      }),
    ).toBe(opened);
  });

  it('falls back to the default when the open profile is deleted', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'deleted',
        changedProfileId: opened,
        commandKind: 'delete',
        openedProfileId: opened,
        visibleOpenedProfileId: opened,
      }),
    ).toBeNull();
  });

  it('falls back to the default when the implicit open profile is deleted', () => {
    expect(
      nextOpenedProfileIdAfterDialog({
        changeKind: 'deleted',
        changedProfileId: opened,
        commandKind: 'delete',
        openedProfileId: null,
        visibleOpenedProfileId: opened,
      }),
    ).toBeNull();
  });
});
